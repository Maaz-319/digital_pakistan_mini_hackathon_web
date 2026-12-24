using FixMyArea.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Data;

public static class Bootstrap
{

    public static async Task Initialize(IServiceProvider services,IConfiguration settings,string? code=null,bool rotate=false)
    {
        var db=services.GetRequiredService<ApplicationDbContext>();
        await db.Database.MigrateAsync();
        var roles=services.GetRequiredService<RoleManager<IdentityRole>>();
        var users=services.GetRequiredService<UserManager<IdentityUser>>();
        await using var tx=await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        void Require(IdentityResult result){
            if(!result.Succeeded)throw new InvalidOperationException(string.Join(", ",result.Errors.Select(e=>e.Description)));
        }
        foreach(var role in new[]{"Citizen","DepartmentOfficer","NgoRepresentative","Admin"})
            if(!await roles.RoleExistsAsync(role))Require(await roles.CreateAsync(new(role)));
        if(!await db.Areas.AnyAsync())
            foreach(var name in "Gulberg|Johar Town|Model Town|DHA|Iqbal Town|Walled City|Shadman|Garden Town|Township|Other Lahore".Split('|'))db.Areas.Add(new(){Name=name});
        if(!await db.Categories.AnyAsync()){
            var departments="Solid Waste Management|Roads and Infrastructure|Water and Sanitation|Municipal Street Lighting|Electricity Distribution|Municipal Enforcement|Traffic Engineering|Parks and Horticulture|Environmental Protection|Municipal Animal Control|Disaster and Flood Management|General Municipal Services"
                .Split('|').Select((n,i)=>new Organization{Name=n+" (pilot)",Code=$"D{i+1:00}"}).ToArray();
            db.Organizations.AddRange(departments);
            await db.SaveChangesAsync();
            async Task Add(string name,string subs,int severity,int primary,int? backup,bool ngo=false){
                var category=new Category{Name=name,Subcategories=subs,Severity=severity,NgoAllowed=ngo};
                db.Categories.Add(category);
                await db.SaveChangesAsync();
                db.RoutingRules.Add(new(){CategoryId=category.Id,OrganizationId=departments[primary-1].Id,BackupId=backup is int i?departments[i-1].Id:null});
            }
            await Add("Garbage and solid waste","Uncollected waste,Overflowing bins,Dumping",2,1,6,true);
            await Add("Roads and potholes","Broken road,Potholes,Speed breakers",3,2,7);
            await Add("Sewerage and drainage","Blocked drain,Sewage overflow,Damaged pipes",3,3,11);
            await Add("Open and damaged manholes","Missing cover,Broken cover",4,3,2);
            await Add("Water supply","Leaks,Contamination,Interruptions",3,3,12);
            await Add("Streetlights","Broken light,Missing light,Malfunction",2,4,5);
            await Add("Electricity infrastructure","Poles,Exposed wires,Local outages",3,5,12);
            await Add("Encroachment","Blocked footpaths,Unauthorized stalls",2,6,2);
            await Add("Traffic infrastructure","Signals,Signs,Road markings",3,7,2);
            await Add("Footpaths and accessibility","Broken paths,Inaccessible ramps",2,2,6);
            await Add("Parks and public spaces","Benches,Playgrounds,Neglected parks",1,8,1,true);
            await Add("Urban flooding","Waterlogged streets,Underpasses",3,3,11);
            await Add("Environmental pollution","Burning waste,Smoke,Noise,Industrial waste",2,9,6);
            await Add("Stray animals","Aggressive dogs,Carcasses,Injured animals",2,10,12);
            await Add("Public infrastructure and safety","Dangerous structures,Fallen trees",3,2,12);
            await Add("Other civic issues","Other municipal issue",2,12,null);
        }
        var pilotDepartments=await db.Organizations
            .Where(o=>!o.IsNgo && o.Code.Length==3 && o.Code.StartsWith("D"))
            .OrderBy(o=>o.Code)
            .ToListAsync();
        bool provisioned=false;
        foreach(var dept in pilotDepartments){
            if(code!=null && code!=dept.Code)continue;
            if(!int.TryParse(dept.Code[1..],out var num) || num<1 || num>12)continue;
            var departmentPassword=settings[$"Bootstrap:Departments:{dept.Code}"];
            var existing = await db.Profiles.FirstOrDefaultAsync(p=>p.OrganizationId==dept.Id);
            var deptEmail=$"{dept.Code.ToLowerInvariant()}@fixmyarea.local";
            if(existing!=null){
                if(!string.IsNullOrEmpty(departmentPassword)){
                    var current=await users.FindByIdAsync(existing.Id);
                    if(current?.Email==deptEmail && await users.IsInRoleAsync(current,"DepartmentOfficer")){
                        if(!await users.HasPasswordAsync(current)){
                            Require(await users.AddPasswordAsync(current,departmentPassword));
                            provisioned=true;
                        }else if(code==dept.Code && rotate){
                            var token=await users.GeneratePasswordResetTokenAsync(current);
                            Require(await users.ResetPasswordAsync(current,token,departmentPassword));
                            provisioned=true;
                        }
                    }
                }
                continue;
            }
            if(await users.FindByEmailAsync(deptEmail)!=null)continue;
            var head=new IdentityUser{UserName=deptEmail,Email=deptEmail,EmailConfirmed=true};
            // Pre-assign each head, but disable password sign-in until individually provisioned.
            Require(string.IsNullOrEmpty(departmentPassword)
                ? await users.CreateAsync(head)
                : await users.CreateAsync(head,departmentPassword));
            Require(await users.AddToRoleAsync(head,"DepartmentOfficer"));
            provisioned=!string.IsNullOrEmpty(departmentPassword);
            var title=dept.Name.EndsWith(" (pilot)",StringComparison.Ordinal)?dept.Name[..^8]:dept.Name;
            db.Profiles.Add(new(){Id=head.Id,Name=$"{title} Head",Language="English",OrganizationId=dept.Id});
        }
        if(code!=null){
            if(!provisioned)throw new InvalidOperationException("Check the pilot department code and secret. Use -Rotate to replace an existing credential.");
            db.AuditLogs.Add(new(){UserId="system",Action=$"Provisioned department credential for {code}"});
        }
        var email=settings["Bootstrap:Email"];
        var password=settings["Bootstrap:Password"];
        if(!string.IsNullOrWhiteSpace(email) && !string.IsNullOrEmpty(password) && (await users.GetUsersInRoleAsync("Admin")).Count==0){
            var admin=new IdentityUser{UserName=email,Email=email,EmailConfirmed=true};
            Require(await users.CreateAsync(admin,password));
            Require(await users.AddToRoleAsync(admin,"Admin"));
            db.Profiles.Add(new(){Id=admin.Id,Name="Administrator",Language="English"});
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
}
