using System.Data;
using System.Security.Claims;
using FixMyArea.Data;
using FixMyArea.Services;
using FixMyArea.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Tests;

// In-process MVC with SQL translation and deterministic empty responses, no live SQL server.
public sealed class ScreenHost : IAsyncDisposable
{
    public WebApplication App { get; }
    public RequestDelegate Handle { get; }
    public ScreenHost()
    {
        var b=WebApplication.CreateBuilder(new WebApplicationOptions{ApplicationName=typeof(CivicService).Assembly.GetName().Name});
        b.Services.AddDataProtection().UseEphemeralDataProtectionProvider();
        b.Services.AddDbContext<ApplicationDbContext>(o=>o.UseSqlServer("Server=localhost;Database=OfflineMvc;Integrated Security=True")
            .AddInterceptors(new WorkflowTests.OfflineConnection(),new WorkflowTests.Replies(sql=>{
                if(sql.StartsWith("SELECT [") && sql.Contains("FROM [Categories]") && sql.Contains("[Subcategories]") && !sql.Contains("JOIN"))return WorkflowTests.Rows(sql,new Category{Id=1,Name="Roads"});
                if(sql.StartsWith("SELECT [") && sql.Contains("FROM [Areas]") && sql.Contains("[Active],") && !sql.Contains("JOIN"))return WorkflowTests.Rows(sql,new Area{Id=1,Name="Lahore"});
                if(sql.StartsWith("SELECT TOP(2)") && sql.Contains("FROM [Organizations]") && !sql.Contains("FROM [VolunteerEvents]"))
                    return WorkflowTests.Rows(sql,new Organization{Id=7,Name="Pilot",IsNgo=true});
                if(sql.StartsWith("SELECT TOP(2)") && sql.Contains("FROM [Complaints]") && !sql.Contains("FROM [VolunteerEvents]") && sql.Contains("[OrganizationId]"))
                    return WorkflowTests.Rows(sql,new Complaint{Id=1,OrganizationId=7,Status="InProgress",ApprovedAt=DateTime.UtcNow});
                if(sql.StartsWith("SELECT TOP(2)") && sql.Contains("FROM [VolunteerEvents]")){
                    var part=sql[..sql.IndexOf("FROM",StringComparison.Ordinal)];
                    var fields=part.Split(',').Take(typeof(VolunteerEvent).GetProperties().Length);
                    var table=WorkflowTests.Rows(string.Join(",",fields)+" FROM",new VolunteerEvent{Id=1,Title="Park cleanup",Capacity=10,Status="Approved",StartsAt=DateTime.UtcNow.AddDays(1)});
                    foreach(var name in new[]{"Organizer","Area","Registered","Tracking","State"})
                        table.Columns.Add(name,name=="Registered"?typeof(int):typeof(string));
                    var n=table.Columns.Count;
                    table.Rows[0][n-5]="Pilot";table.Rows[0][n-4]="Lahore";table.Rows[0][n-3]=0;
                    return table;
                }
                if(sql.StartsWith("SELECT MAX(")){var dates=new DataTable();dates.Columns.Add("Date",typeof(DateTime));dates.Rows.Add(DBNull.Value);return dates;}
                if(sql.StartsWith("SELECT COUNT("))return WorkflowTests.Column(0);
                if(sql.StartsWith("SELECT CASE") && sql.Contains("EXISTS"))return WorkflowTests.Column(false);
                return new DataTable();
            })));
        b.Services.AddIdentity<IdentityUser,IdentityRole>(o=>o.Stores.MaxLengthForKeys=128).AddEntityFrameworkStores<ApplicationDbContext>();
        b.Services.AddScoped<CivicService>();
        b.Services.AddHttpContextAccessor();
        b.Services.AddControllersWithViews(o=>o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
        App=b.Build();
        App.UseRouting();
        App.UseAuthentication();
        App.UseAuthorization();
        ((IApplicationBuilder)App).UseEndpoints(e=>e.MapControllerRoute("default","{controller=Home}/{action=Index}/{id?}"));
        Handle=((IApplicationBuilder)App).Build();
    }
    public ValueTask DisposeAsync()=>App.DisposeAsync();
}
public class MvcTests(ScreenHost host):IClassFixture<ScreenHost>
{
    [Theory]
    [InlineData("/")]
    [InlineData("/Account/Register")]
    [InlineData("/Account/Profile","Citizen")]
    [InlineData("/Complaints/Details/1","Citizen")]
    [InlineData("/Volunteer/Details/1")]
    [InlineData("/Department","DepartmentOfficer")]
    [InlineData("/Department/Analytics","DepartmentOfficer")]
    [InlineData("/Department/Complaint/1","DepartmentOfficer")]
    [InlineData("/Ngo/Opportunities","NgoRepresentative")]
    [InlineData("/Ngo/Events","NgoRepresentative")]
    [InlineData("/Ngo/Events/Create","NgoRepresentative")]
    [InlineData("/Admin/OrganizationApplications/Review/1","Admin")]
    [InlineData("/Admin/Resolution/Review/1","Admin")]
    [InlineData("/Admin/Complaints/Review/1","Admin")]
    [InlineData("/Account/Login")]
    [InlineData("/Account/AdminLogin")]
    [InlineData("/Volunteer")]
    [InlineData("/Analytics")]
    [InlineData("/Analytics/Print")]
    [InlineData("/Explore")]
    [InlineData("/Leaderboard")]
    [InlineData("/Dashboard","Citizen")]
    [InlineData("/Complaints/Create","Citizen")]
    [InlineData("/Complaints/Drafts","Citizen")]
    [InlineData("/Notification","Citizen")]
    [InlineData("/Organization/Apply","Citizen")]
    [InlineData("/Admin/Dashboard","Admin")]
    [InlineData("/Admin/Complaints","Admin")]
    [InlineData("/Admin/OrganizationApplications","Admin")]
    [InlineData("/Admin/Resolution","Admin")]
    [InlineData("/Admin/Interventions","Admin")]
    [InlineData("/Admin/Users","Admin")]
    [InlineData("/Admin/Categories","Admin")]
    [InlineData("/Admin/Areas","Admin")]
    [InlineData("/Admin/Organizations","Admin")]
    [InlineData("/Admin/RoutingRules","Admin")]
    [InlineData("/Admin/Comments","Admin")]
    [InlineData("/Admin/VolunteerEvents","Admin")]
    [InlineData("/Admin/AuditLogs","Admin")]
    [InlineData("/Admin/Dashboard","",302)]
    [InlineData("/Admin/Users","Citizen",302)]
    [InlineData("/Department","",302)]
    [InlineData("/Ngo/Events","",302)]
    [InlineData("/Account/Profile","",302)]
    [InlineData("/Complaints/Create","",302)]
    [InlineData("/Account/Login","",400,"POST")]
    [InlineData("/Account/AdminLogin","",400,"POST")]
    [InlineData("/Account/Register","",400,"POST")]
    [InlineData("/Account/Logout","Citizen",400,"POST")]
    [InlineData("/Account/ChangePassword","Citizen",400,"POST")]
    [InlineData("/Account/Profile","Citizen",400,"POST")]
    [InlineData("/Admin/Areas","Admin",400,"POST")]
    [InlineData("/Admin/DepartmentPassword","Admin",400,"POST")]
    [InlineData("/Admin/DepartmentPassword","Citizen",302,"POST")]
    [InlineData("/Admin/DepartmentPassword","DepartmentOfficer",302,"POST")]
    [InlineData("/Admin/DepartmentPassword","NgoRepresentative",302,"POST")]
    [InlineData("/Admin/Organizations","Admin",400,"POST")]
    [InlineData("/Admin/RoutingRules","Admin",400,"POST")]
    [InlineData("/Admin/Users","NgoRepresentative",302)]
    [InlineData("/Admin/Users","DepartmentOfficer",302)]
    [InlineData("/Department","Citizen",302)]
    [InlineData("/Ngo/Events","DepartmentOfficer",302)]
    [InlineData("/Ngo/Events","Citizen",302)]
    [InlineData("/Complaints/Create","DepartmentOfficer",302)]
    [InlineData("/Complaints/Create","NgoRepresentative",302)]
    [InlineData("/Complaints/Interact/1","Citizen",400,"POST")]
    [InlineData("/Department/Update/1","DepartmentOfficer",400,"POST")]
    [InlineData("/Admin/Resolution/Decide/1","Admin",400,"POST")]
    [InlineData("/Ngo/Events/Create","NgoRepresentative",400,"POST")]
    public async Task Request(string path,string role="",int status=200,string method="GET")
    {
        using var scope=host.App.Services.CreateScope();
        var ctx=new DefaultHttpContext{RequestServices=scope.ServiceProvider};
        ctx.Request.Host=new HostString("localhost");ctx.Request.Scheme="https";
        ctx.Request.Method=method;ctx.Request.Path=path;
        if(role.Length>0){
            ctx.User=new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,"test"),new Claim(ClaimTypes.Role,role)},"testing"));
            var db=scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            db.Profiles.Attach(new Profile{Id="test",Name="Test Citizen",OrganizationId=role is "DepartmentOfficer" or "NgoRepresentative"?7:null});
            if(path.EndsWith("/1")){
                db.Applications.Attach(new Application{Id=1,UserId="test",AreaId=1});
                db.Complaints.Attach(new Complaint{Id=1,AreaId=1,CategoryId=1,ReporterId="test",Status="Reported",ApprovedAt=DateTime.UtcNow});
            }
            db.Users.Attach(new IdentityUser{Id="test",Email="test@example.invalid"});
        }
        var accessor=scope.ServiceProvider.GetRequiredService<IHttpContextAccessor>();
        accessor.HttpContext=ctx;
        using var output=new MemoryStream();
        ctx.Response.Body=output;
        try{await host.Handle(ctx);}finally{accessor.HttpContext=null;}
        if (status == 200 && path == "/Admin/Organizations")
        {
            var markup = System.Text.Encoding.UTF8.GetString(output.ToArray());
            Assert.Contains("Add government organization", markup);
            Assert.Contains("name=\"headName\"", markup);
            Assert.Contains("name=\"email\"", markup);
            Assert.Contains("name=\"password\" type=\"password\"", markup);
            Assert.Contains("name=\"confirm\" type=\"password\"", markup);
            Assert.DoesNotContain("PasswordHash", markup);
        }
        Assert.Equal(status,ctx.Response.StatusCode);
        if(status==200)Assert.Contains("FixMyArea",System.Text.Encoding.UTF8.GetString(output.ToArray()));
        if(status==302)Assert.Contains(role==""?"/Account/Login":"/Account/AccessDenied",ctx.Response.Headers.Location.ToString());
    }
}



