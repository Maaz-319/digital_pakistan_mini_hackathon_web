using FixMyArea.Data;
using FixMyArea.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Threading.RateLimiting;
using System.Security.Claims;

var provisioning = args.Length >= 2 && args[0] == "--provision-head";
var app = await Program.BuildPilot(WebApplication.CreateBuilder(args), provisioning ? args[1] : null,
    provisioning && args.Length == 4 && args[2] == "--rotate-head" && args[3] == "true");
if(provisioning){
    Console.WriteLine($"Provisioned {args[1]}. The web server was not started.");
    await app.DisposeAsync();
    return;
}
await app.RunAsync();

public partial class Program
{
public static async Task<WebApplication> BuildPilot(WebApplicationBuilder builder, string? code=null, bool rotate=false)
{
builder.Services.AddDbContext<ApplicationDbContext>(o=>o.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddIdentity<IdentityUser,IdentityRole>(o=>{
    o.Stores.MaxLengthForKeys=128; o.User.RequireUniqueEmail=true;
    o.Password.RequiredLength=10;
    o.Lockout.MaxFailedAccessAttempts=5;
}).AddEntityFrameworkStores<ApplicationDbContext>().AddDefaultTokenProviders();
builder.Services.ConfigureApplicationCookie(o=>{
    o.Cookie.HttpOnly=true;
    o.Cookie.SameSite=SameSiteMode.Lax;
    o.Cookie.SecurePolicy=builder.Environment.IsDevelopment()?CookieSecurePolicy.SameAsRequest:CookieSecurePolicy.Always;
    o.ExpireTimeSpan=TimeSpan.FromHours(8);
});
builder.Services.Configure<SecurityStampValidatorOptions>(o=>o.ValidationInterval=TimeSpan.Zero);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<CivicService>();
builder.Services.AddHostedService<DeadlineWorker>();
builder.Services.AddControllersWithViews(o=>o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
builder.Services.AddRateLimiter(o=>{
    o.RejectionStatusCode=429;
    o.GlobalLimiter=PartitionedRateLimiter.Create<HttpContext,string>(ctx=>
        HttpMethods.IsPost(ctx.Request.Method)?RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString()??"local",
        _=>new(){PermitLimit=60,Window=TimeSpan.FromMinutes(1)}):RateLimitPartition.GetNoLimiter("read"));
});
builder.WebHost.ConfigureKestrel(o=>{
    o.AddServerHeader=false;
    o.Limits.MaxRequestBodySize=10*1024*1024;
});
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(o=>{
    o.MultipartBodyLengthLimit=10*1024*1024;
    o.ValueLengthLimit=65536;
    o.ValueCountLimit=256;
});
var app=builder.Build();
using(var scope=app.Services.CreateScope())await Bootstrap.Initialize(scope.ServiceProvider,app.Configuration,code,rotate);
app.UseExceptionHandler(handler=>handler.Run(async ctx=>{ctx.Response.StatusCode=500;await ctx.Response.WriteAsync("Unable to complete this request.");}));
if(!app.Environment.IsDevelopment()){
    app.UseHsts();
    app.UseHttpsRedirection();
}
app.Use(async (ctx,next)=>{
    var h=ctx.Response.Headers;
    h["X-Content-Type-Options"]="nosniff";
    h["X-Frame-Options"]="DENY";
    if(ctx.Request.Path.StartsWithSegments("/Account")) h.CacheControl="private, no-store";
    h["Referrer-Policy"]="strict-origin-when-cross-origin";
    h["Permissions-Policy"]="geolocation=(),camera=(),microphone=()";
    h["Content-Security-Policy"]="default-src 'self'; img-src 'self' data: https://*.tile.openstreetmap.org https://tile.openstreetmap.org https://unpkg.com; script-src 'self' https://unpkg.com/leaflet@1.9.4/dist/leaflet.js; style-src 'self' 'unsafe-inline' https://unpkg.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
    try{await next();}
    catch(DbUpdateConcurrencyException) when(!ctx.Response.HasStarted){
        ctx.Response.Clear();ctx.Response.StatusCode=409;
        await ctx.Response.WriteAsync("This record changed. Refresh the page and try again.");
    }
});
app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.Use(async(ctx,next)=>{
    if(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) is string uid){
        var db=ctx.RequestServices.GetRequiredService<ApplicationDbContext>();
        var p=await db.Profiles.FindAsync(uid);
        if(p==null || p.Suspended || (p.OrganizationId is int team && !await db.Organizations.AnyAsync(o=>o.Id==team && o.Active) && !ctx.Request.Path.StartsWithSegments("/Account"))){ctx.Response.StatusCode=403;return;}
        ctx.Response.Headers.CacheControl="private, no-store";
    }
    await next();
});
app.UseAuthorization();
app.MapControllerRoute("default","{controller=Home}/{action=Index}/{id?}");
return app;
}
}




