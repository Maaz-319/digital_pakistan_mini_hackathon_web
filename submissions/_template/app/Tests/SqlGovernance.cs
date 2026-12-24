using Microsoft.EntityFrameworkCore;
using Xunit;

namespace FixMyArea.Tests;

public partial class SqlLiveTests
{
    [LiveFact]
    public async Task Governance()
    {
        await using var run = await LivePilot.Start();
        var admin = await run.Admin();
        var ngo = await run.Official(true);
        var citizen = await run.Register();
        var tag = Guid.NewGuid().ToString("N")[..10].ToUpperInvariant();
        var areaName = $"Pilot district {tag}";
        var categoryName = $"Public gardens {tag}";
        var departmentName = $"Gardens department {tag}";
        var code = $"GD{tag}";
        int areaId = 0, categoryId = 0, organizationId = 0, backupId = 0, ruleId = 0, johar = 0;

        // Create through the same forms administrators use. Exercise uniqueness and normalization.
        var area = new { id = 0, name = areaName, active = true };
        await admin.Post("/Admin/Areas", area);
        await admin.Post("/Admin/Areas", area);
        await admin.Post("/Admin/Categories", new {
            id = 0, name = categoryName, severity = 2, active = true, ngoAllowed = true,
            subcategories = "Beds, Paths, beds,  "
        });
        await run.Read(async db =>
        {
            areaId = (await db.Areas.SingleAsync(a => a.Name == areaName && a.Active)).Id;
            var category = await db.Categories.SingleAsync(c => c.Name == categoryName);
            categoryId = category.Id;
            Assert.True(category.Active && category.NgoAllowed);
            Assert.Equal("Beds, Paths", category.Subcategories);
            backupId = (await db.Organizations.SingleAsync(o => o.Code == "D12")).Id;
            johar = (await db.Areas.SingleAsync(a => a.Name == "Johar Town" && a.Active)).Id;
        });

        var email = $"head{tag}@example.invalid";
        var password = $"Pilot!{tag}5a";
        string officerId = "";
        await admin.Post("/Admin/Organizations", new {
            id = 0, name = departmentName, code, areaId, active = true, email, headName = "Gardens",
            password = "weak", confirm = "weak"
        });
        await run.Read(async db => Assert.False(await db.Organizations.AnyAsync(o => o.Code == code)));
        await admin.Post("/Admin/Organizations", new {
            email, headName = "Gardens", password, confirm = password,
            id = 0, name = departmentName, code = code.ToLowerInvariant(), areaId,
            active = true, isNgo = false, qualified = false
        });
        await run.Read(async db =>
        {
            var org = await db.Organizations.SingleAsync(o => o.Name == departmentName);
            organizationId = org.Id;
            Assert.Equal(code, org.Code);
            Assert.Equal(areaId, org.AreaId);
            Assert.True(org.Active);
            Assert.False(org.IsNgo);
            officerId = (await db.Profiles.SingleAsync(p => p.OrganizationId == org.Id)).Id;
            Assert.Equal(email, (await db.Users.SingleAsync(u => u.Id == officerId)).Email);
        });
        var officer = run.Visitor();
        var login = new { Login=email, SelectedRole=$"Org:{organizationId}", password };
        await officer.Post("/Account/Login",login);
        await officer.Get("/Department");
        var next = password + "2";
        await admin.Post("/Admin/DepartmentPassword", new {id=backupId,officerId,password=next,confirm=next},expected:404);
        await admin.Post("/Admin/DepartmentPassword", new {id=organizationId,officerId,password=next,confirm=next});
        await officer.Get("/Department",302);
        await run.Visitor().Post("/Account/Login",login,expected:200);
        var replacement = run.Visitor();
        await replacement.Post("/Account/Login",new {login.Login,login.SelectedRole,password=next});
        await replacement.Get("/Department");
        await run.Read(async db => {
            Assert.Single(await db.Profiles.Where(p=>p.OrganizationId==organizationId).ToListAsync());
        });

        object Rule(int id, int backup, string subcategory, bool active = true) =>
            new { id, areaId, categoryId, organizationId, backupId = backup, subcategory, active };

        await admin.Post("/Admin/RoutingRules", Rule(0, organizationId, "Paths"));
        await admin.Post("/Admin/RoutingRules", Rule(0, backupId, "Unknown"));
        await run.Read(async db =>
        {
            Assert.False(await db.RoutingRules.AnyAsync(r => r.CategoryId == categoryId));
        });
        await admin.Post("/Admin/RoutingRules", Rule(0, backupId, "Beds"));
        await admin.Post("/Admin/RoutingRules", Rule(0, backupId, "Beds"));
        await run.Read(async db =>
        {
            var rule = await db.RoutingRules.SingleAsync(r => r.CategoryId == categoryId);
            ruleId = rule.Id;
            Assert.True(rule.Active);
            Assert.Equal(areaId, rule.AreaId);
            Assert.Equal(organizationId, rule.OrganizationId);
            Assert.Equal(backupId, rule.BackupId);
            Assert.Equal("Beds", rule.Subcategory);
        });

        await admin.Post("/Admin/RoutingRules", Rule(ruleId, backupId, "Paths"));
        Assert.Contains(departmentName, await admin.Get("/Admin/Organizations"));
        Assert.Contains(areaName, await admin.Get("/Admin/Areas"));
        Assert.Contains(categoryName, await admin.Get("/Admin/Categories"));
        Assert.Contains($"{categoryName} Paths", await admin.Get("/Admin/RoutingRules"));
        await run.Read(async db =>
        {
            Assert.Equal("Paths", (await db.RoutingRules.SingleAsync(r => r.Id == ruleId)).Subcategory);
        });

        // Confirm that a newly provisioned department receives work through its area rule.
        await citizen.Post("/Complaints/Create", new {
            areaId, categoryId, Latitude="31.47", Longitude="74.27", Subcategory="Paths",
            Description="Damaged garden pathway near the main entrance"
        }, photo:true);
        int reportId = 0;
        await run.Read(async db => {
            reportId = await db.Complaints.Where(c => c.CategoryId == categoryId).Select(c => c.Id).SingleAsync();
        });
        await admin.Post($"/Admin/Complaints/Review/{reportId}", new {
            decision="Approve", categoryId, subcategory="Paths", severity=2
        });
        string tracking = "";
        await run.Read(async db => {
            var assigned = await db.Complaints.SingleAsync(c => c.Id == reportId);
            Assert.Equal(organizationId, assigned.OrganizationId);
            tracking = assigned.TrackingId;
        });
        Assert.Contains(tracking, await replacement.Get("/Department"));

        // Exercise the first password on an existing passwordless pilot head.
        string fallbackHead = "";
        await run.Read(async db => {
            fallbackHead = await db.Profiles.Where(p => p.OrganizationId == backupId).Select(p => p.Id).SingleAsync();
        });
        var initial = $"Fallback!{tag}3a";
        await admin.Post("/Admin/DepartmentPassword", new {
            id=backupId, officerId=fallbackHead, password=initial, confirm=initial
        });
        var fallback = run.Visitor();
        await fallback.Post("/Account/Login",new {
            Login="d12@fixmyarea.local", SelectedRole=$"Org:{backupId}", Password=initial
        });
        Assert.DoesNotContain(tracking, await fallback.Get("/Department"));

        // These records are retired in place to preserve historical references.
        await admin.Post("/Admin/RoutingRules", Rule(ruleId, backupId, "Paths", false));
        await admin.Post("/Admin/Organizations", new {
            id = organizationId, name = departmentName + " West", code, areaId,
            active = false, isNgo = false, qualified = false
        });
        await admin.Post("/Admin/Categories", new {
            id = categoryId, name = categoryName, severity = 3, active = false,
            ngoAllowed = false, subcategories = "Paths"
        });
        await admin.Post("/Admin/Areas", new { id = areaId, name = areaName + " West", active = false });
        await admin.Post("/Admin/RoutingRules", Rule(ruleId, backupId, "Paths"));
        await run.Read(async db =>
        {
            Assert.False((await db.RoutingRules.SingleAsync(r => r.Id == ruleId)).Active);
            var org = await db.Organizations.SingleAsync(o => o.Id == organizationId);
            Assert.False(org.Active);
            Assert.Equal(departmentName + " West", org.Name);
            var retired = await db.Areas.SingleAsync(a => a.Id == areaId);
            Assert.False(retired.Active);
            Assert.Equal(areaName + " West", retired.Name);
            var category = await db.Categories.SingleAsync(c => c.Id == categoryId);
            Assert.False(category.Active);
            Assert.False(category.NgoAllowed);
            Assert.Equal(3, category.Severity);
            Assert.True(await db.AuditLogs.AnyAsync(l => l.Action.Contains(code)));
        });
        Assert.Contains(departmentName, await admin.Get($"/Admin/AuditLogs?q={code}"));

        // A rejected event can be corrected, but publication requires fresh approval.
        var title = $"Johar cleanup {tag}";
        var start = DateTime.UtcNow.Date.AddDays(3).AddHours(8);
        object EventForm(string location, int district) => new {
            title, activity = "Park cleanup", description = "Collect litter along the garden paths.",
            safety = "Wear gloves and stay on marked paths.", location, capacity = 1, areaId = district,
            latitude = "31.4697", longitude = "74.2728",
            startsAt = start.ToString("s"), endsAt = start.AddHours(2).ToString("s")
        };
        await ngo.Get("/Ngo/Events/Create");
        await ngo.Post("/Ngo/Events/Create", EventForm("West entrance", areaId), expected:200);
        await run.Read(async db =>
        {
            Assert.False(await db.VolunteerEvents.AnyAsync(e => e.Title == title));
        });
        await ngo.Post("/Ngo/Events/Create", EventForm("Park entrance", johar));
        int eventId = 0;
        await run.Read(async db =>
        {
            var e = await db.VolunteerEvents.SingleAsync(e => e.Title == title);
            eventId = e.Id;
            Assert.Equal("Pending", e.Status);
            Assert.Equal(johar, e.AreaId);
            Assert.Equal(start, e.StartsAt);
            Assert.Equal(1, e.Capacity);
            Assert.True(await db.Organizations.AnyAsync(o => o.Id == e.OrganizationId && o.IsNgo && o.Active));
        });
        var review = $"/Admin/VolunteerEvents/{eventId}";
        var manage = $"/Ngo/Events/{eventId}";
        var edit = $"/Ngo/Events/Edit/{eventId}";
        var details = $"/Volunteer/Details/{eventId}";
        var join = $"/Volunteer/Join/{eventId}";
        var listing = $"/Volunteer?q={tag}";
        async Task CheckStatus(string status)
        {
            await run.Read(async db =>
            {
                var e = await db.VolunteerEvents.SingleAsync(e => e.Id == eventId);
                Assert.Equal(status, e.Status);
            });
        }

        Assert.Contains(title, await admin.Get("/Admin/VolunteerEvents?status=Pending"));
        Assert.DoesNotContain(title, await citizen.Get(listing));
        await admin.Post(review, new { decision = "Rejected", reason = "" });
        await CheckStatus("Pending");
        const string reason = "Specify the exact meeting gate";
        await admin.Post(review, new { decision = "Rejected", reason });
        await CheckStatus("Rejected");
        Assert.DoesNotContain(title, await citizen.Get(listing));
        await run.Read(async db =>
        {
            Assert.True(await db.Notices.AnyAsync(n => n.Url == "/Ngo/Events" &&
                n.Message.Contains(title) && n.Message.Contains(reason)));
        });
        Assert.Contains(title, await ngo.Get(edit));
        await ngo.Post(edit, EventForm("North gate", johar));
        await CheckStatus("Pending");
        await admin.Post(review, new { decision = "Approved" });
        await CheckStatus("Approved");
        Assert.Contains(title, await citizen.Get(listing));
        Assert.Contains("North gate", await citizen.Get(details));

        // Duplicate joins and another citizen competing for a full event must preserve the original seat.
        var other = await run.Register();
        await citizen.Post(join, new { });
        Assert.Contains("Leave event", await citizen.Get(details));
        Assert.Contains("Event full", await other.Get(details));
        await citizen.Post(join, new { });
        await other.Post(join, new { });
        Assert.Contains("Participants (1)", await ngo.Get("/Ngo/Events"));
        await citizen.Post($"/Volunteer/Leave/{eventId}", new { });
        await run.Read(async db =>
        {
            Assert.False(await db.Registrations.AnyAsync(r => r.VolunteerEventId == eventId));
        });
        await other.Post(join, new { });
        Assert.Contains("Leave event", await other.Get(details));

        // Editing an approved event hides it until reapproval and alerts the existing participant.
        await ngo.Post(edit, EventForm("South gate", johar));
        await CheckStatus("Pending");
        Assert.DoesNotContain(title, await citizen.Get(listing));
        await run.Read(async db =>
        {
            var seat = await db.Registrations.SingleAsync(r => r.VolunteerEventId == eventId);
            Assert.True(await db.Notices.AnyAsync(n => n.UserId == seat.UserId &&
                n.Message.Contains(title) && n.Message.Contains("awaiting review")));
        });
        await admin.Post(review, new { decision = "Approved" });
        Assert.Contains("South gate", await other.Get(details));
        await ngo.Post(manage, new { decision = "Completed" });
        await CheckStatus("Approved");
        await ngo.Post(manage, new { decision = "Cancelled" });
        await CheckStatus("Cancelled");
        Assert.Contains("Registration closed", await other.Get(details));
        await citizen.Post(join, new { });
        await run.Read(async db =>
        {
            var seat = await db.Registrations.SingleAsync(r => r.VolunteerEventId == eventId);
            Assert.True(await db.Notices.AnyAsync(n => n.UserId == seat.UserId &&
                n.Url == details && n.Message.Contains(title) && n.Message.Contains("Cancelled")));
            Assert.True(await db.AuditLogs.AnyAsync(l => l.Action.Contains($"Event #{eventId} Cancelled")));
        });
    }
}

