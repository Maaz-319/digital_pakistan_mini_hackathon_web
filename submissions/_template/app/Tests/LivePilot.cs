using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;
using FixMyArea.Data;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FixMyArea.Tests;

public sealed class LiveFactAttribute : FactAttribute
{
    public LiveFactAttribute()
    {
        if(string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("FMA_TEST_SQL")))
            Skip="Set FMA_TEST_SQL to a SQL Server with permission to create disposable test databases.";
    }
}

public sealed class LivePilot : IAsyncDisposable
{
    readonly string password = "Test!Ab7" + Guid.NewGuid().ToString("N");
    readonly string root = Path.Combine(Path.GetTempPath(), "FixMyArea-"+Guid.NewGuid().ToString("N"));
    readonly List<Browser> sessions = [];
    WebApplication app = null!;
    string master = "";
    string name = "";
    bool created;
    public static async Task<LivePilot> Start(){
        var run=new LivePilot();
        try{await run.Initialize();return run;}
        catch{await run.DisposeAsync();throw;}
    }

    async Task Initialize(){
        var sql=new SqlConnectionStringBuilder(Environment.GetEnvironmentVariable("FMA_TEST_SQL")){
            InitialCatalog="master",Pooling=false,ConnectTimeout=12
        };
        if(!string.IsNullOrEmpty(sql.AttachDBFilename))throw new InvalidOperationException("File attachments are unsupported.");
        master=sql.ConnectionString;
        name="FmaTest_"+Guid.NewGuid().ToString("N");
        await Execute($"CREATE DATABASE [{name}]");
        created=true;
        sql.InitialCatalog=name;
        Directory.CreateDirectory(root);
        var b=WebApplication.CreateBuilder(new WebApplicationOptions{
            ApplicationName=typeof(ApplicationDbContext).Assembly.GetName().Name,
            EnvironmentName="Development",ContentRootPath=root
        });
        b.Configuration["ConnectionStrings:DefaultConnection"]=sql.ConnectionString;
        b.Configuration["Bootstrap:Email"]="admin@example.invalid";
        b.Configuration["Bootstrap:Password"]=password;
        b.Configuration["Bootstrap:Departments:D03"]=password;
        b.Configuration["urls"]="http://127.0.0.1:0";
        b.Services.AddDataProtection().UseEphemeralDataProtectionProvider();
        b.Logging.ClearProviders();
        app=await global::Program.BuildPilot(b);
        await app.StartAsync();
        await Read(async db=>{
            Assert.Empty(await db.Database.GetPendingMigrationsAsync());
            Assert.Equal(16,await db.Categories.CountAsync());
            Assert.Equal(12,await db.Organizations.CountAsync());
        });
    }

    async Task Execute(string statement){
        await using var connection=new SqlConnection(master);
        await connection.OpenAsync();
        await using var command=connection.CreateCommand();
        command.CommandText=statement;
        await command.ExecuteNonQueryAsync();
    }

    public async Task Read(Func<ApplicationDbContext,Task> check){
        await using var scope=app.Services.CreateAsyncScope();
        await check(scope.ServiceProvider.GetRequiredService<ApplicationDbContext>());
    }
    public Browser Visitor(){
        var actor=new Browser(app.Urls.Single());
        sessions.Add(actor);
        return actor;
    }
    public async Task<Browser> Login(string email,string selectedRole="Citizen",string? loginPath=null){
        var actor=Visitor();
        actor.Email=email;
        if(loginPath!=null)await actor.Post(loginPath,new{Login=email,Password=password});
        else await actor.Post("/Account/Login",new{SelectedRole=selectedRole,Login=email,Password=password});
        await actor.Get("/Account/Profile");
        return actor;
    }
    public Task<Browser> Admin()=>Login("admin@example.invalid",loginPath:"/Account/AdminLogin");
    public async Task<Browser> Register(){
        var actor=Visitor();
        actor.Email="a"+Guid.NewGuid().ToString("N")+"@example.invalid";
        await actor.Post("/Account/Register",new{Name="Pilot User",actor.Email,Password=password,Confirm=password,AreaId=2,Alerts=true});
        await actor.Get("/Dashboard");
        return actor;
    }
    public async Task<Browser> Official(bool ngo){
        if(!ngo){
            int team=0;
            await Read(async db=>team=await db.Organizations.Where(o=>o.Code=="D03").Select(o=>o.Id).SingleAsync());
            return await Login("d03@fixmyarea.local",$"Org:{team}");
        }
        var applicant=await Register();
        await applicant.Post("/Organization/Apply",new{
            Representative="Test Officer",Name="Pilot cleanup",Type="NGO",
            applicant.Email,Phone="03001234567",Description="Pilot organization",Capabilities="Pilot crew",AreaId=2,Categories=11
        });
        int id=0,orgId=0;
        await Read(async db=>id=await db.Applications.Where(a=>a.Email==applicant.Email).Select(a=>a.Id).SingleAsync());
        var admin=await Admin();
        await admin.Post("/Admin/OrganizationApplications/Review/"+id,new{decision="Approved",reason="Pilot verification",qualified=true});
        await Read(async db=>orgId=await db.Profiles.Where(p=>db.Users.Any(u=>u.Id==p.Id && u.Email==applicant.Email)).Select(p=>p.OrganizationId!.Value).SingleAsync());
        var actor=await Login(applicant.Email,$"Org:{orgId}");
        await actor.Get("/Ngo/Events");
        return actor;
    }
    public async ValueTask DisposeAsync(){
        foreach(var actor in sessions)actor.Dispose();
        if(app!=null){await app.StopAsync();await app.DisposeAsync();}
        // Only the randomly named database that this test successfully created is eligible.
        if(created && Regex.IsMatch(name,"^FmaTest_[a-f0-9]{32}$")) {
            await Execute($"DROP DATABASE [{name}]");
            created=false;
        }
        if(Directory.Exists(root))Directory.Delete(root,true);
    }
}

public sealed class Browser(string url) : IDisposable
{
    readonly HttpClient http=new(new HttpClientHandler{AllowAutoRedirect=false}){BaseAddress=new Uri(url)};
    public string Email {get;set;}="";
    public async Task<string> Get(string path,int expected=200){
        using var response=await http.GetAsync(path);
        var body=await response.Content.ReadAsStringAsync();
        Assert.True((int)response.StatusCode==expected,$"GET {path} returned {response.StatusCode} {response.Headers.Location} {Error(body)}");
        return body;
    }
    static string Error(string body){
        var text=WebUtility.HtmlDecode(Regex.Replace(body,"<[^>]+>"," ")).Trim();
        return text[..Math.Min(text.Length,450)];
    }
    public async Task Post(string path,object values,bool photo=false,int expected=302){
        var html=await Get("/");
        var match=Regex.Match(html,"name=\"__RequestVerificationToken\"[^>]+value=\"([^\"]+)\"");
        if(!match.Success){
            html=await Get("/Account/Login");
            match=Regex.Match(html,"name=\"__RequestVerificationToken\"[^>]+value=\"([^\"]+)\"");
        }
        Assert.True(match.Success,"Missing antiforgery form field.");
        using var form=new MultipartFormDataContent();
        form.Add(new StringContent(match.Groups[1].Value),"__RequestVerificationToken");
        foreach(var field in values.GetType().GetProperties())
            if(field.GetValue(values) is object value)form.Add(new StringContent(Convert.ToString(value,CultureInfo.InvariantCulture)!),field.Name);
        if(photo)form.Add(new ByteArrayContent(Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")),"Photo","pilot.png");
        using var response=await http.PostAsync(path,form);
        Assert.True((int)response.StatusCode==expected && !(response.Headers.Location?.ToString().Contains("/Account/AccessDenied")??false),
            $"POST {path} returned {response.StatusCode} {response.Headers.Location} {Error(await response.Content.ReadAsStringAsync())}");
    }
    public void Dispose()=>http.Dispose();
}

