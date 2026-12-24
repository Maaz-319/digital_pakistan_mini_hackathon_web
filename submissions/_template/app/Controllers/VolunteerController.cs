using System.ComponentModel.DataAnnotations;
using System.Globalization;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class EventForm
{
    public static readonly string[] Activities = ["Litter collection", "Park cleanup", "Beautification", "Community awareness"];
    [Required, StringLength(120)] public string Title { get; set; } = "";
    public IFormFile? Cover { get; set; }
    [Required] public string Activity { get; set; } = "";
    [Required, StringLength(2000)] public string Description { get; set; } = "";
    [Required, StringLength(240), RegularExpression(@"^[^\r\n]+$")] public string Location { get; set; } = "";
    [Required, StringLength(1500)] public string Safety { get; set; } = "";
    [Range(1, int.MaxValue)] public int Capacity { get; set; }
    public int AreaId { get; set; }
    public int? ComplaintId { get; set; }
    [Required, Range(-90d,90d)] public double? Latitude { get; set; }
    [Required, Range(-180d,180d)] public double? Longitude { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }

    // Preserve readable descriptions and venue coordinates in the existing event schema.
    public static EventForm Read(VolunteerEvent e)
    {
        var description = e.Description.Split('\n', 2);
        var place = e.Location.Split("\ngeo:", 2);
        var pin = place.Last().Split(',');
        bool typed = description.Length == 2 && Activities.Contains(description[0]);
        return new() {
            Title = e.Title, Description = typed ? description[1] : e.Description,
            Activity = typed ? description[0] : "", Location = place[0], Safety = e.Safety,
            Latitude = place.Length == 2 && double.TryParse(pin[0], CultureInfo.InvariantCulture, out var lat) ? lat : null,
            Longitude = place.Length == 2 && double.TryParse(pin.Last(), CultureInfo.InvariantCulture, out var lng) ? lng : null,
            Capacity = e.Capacity, AreaId = e.AreaId, ComplaintId = e.ComplaintId,
            StartsAt = e.StartsAt, EndsAt = e.EndsAt
        };
    }

    public void Apply(VolunteerEvent e)
    {
        e.Title = Title.Trim();
        e.Description = Activity + "\n" + Description.Trim();
        e.Location = Location.Trim() + FormattableString.Invariant($"\ngeo:{Latitude},{Longitude}");
        e.Safety = Safety.Trim();
        e.Capacity = Capacity;
        e.AreaId = AreaId;
        e.ComplaintId = ComplaintId;
        e.StartsAt = DateTime.SpecifyKind(StartsAt, DateTimeKind.Utc);
        e.EndsAt = DateTime.SpecifyKind(EndsAt, DateTimeKind.Utc);
        e.Status = "Pending";
    }
}

public record EventCard(VolunteerEvent Event, string Organizer, string Area, int Registered, string? Tracking, string? State)
{
    public int Available => Math.Max(0, Event.Capacity - Registered);
    public string Display => Event.Status != "Approved" ? Event.Status :
        Event.EndsAt <= DateTime.UtcNow ? "Ended" : Event.StartsAt <= DateTime.UtcNow ? "Underway" :
        Available == 0 ? "Full" : "Upcoming";
}

public class VolunteerController(ApplicationDbContext db, CivicService civic) : Controller
{
    private string CoverPath(int id) => Path.Combine(civic.Storage, "Volunteer", $"{id}.jpg");

    [HttpGet("/Media/Volunteer/{id:int}"), ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Cover(int id)
    {
        var path = CoverPath(id);
        if (!System.IO.File.Exists(path)) return NotFound();
        if (!User.IsInRole("Admin") && !await Published().AnyAsync(e => e.Id == id))
        {
            if (!User.IsInRole("NgoRepresentative") || await Team() is not Organization team ||
                !await db.VolunteerEvents.AnyAsync(e => e.Id == id && e.OrganizationId == team.Id)) return NotFound();
        }
        return PhysicalFile(path, "image/jpeg");
    }

    private Task<Organization?> Team() => db.Organizations.SingleOrDefaultAsync(o => o.IsNgo && o.Active &&
        db.Profiles.Any(p => p.Id == civic.UserId && !p.Suspended && p.OrganizationId == o.Id));

    private IQueryable<VolunteerEvent> Published() => db.VolunteerEvents.Where(e =>
        (e.Status == "Approved" || e.Status == "Completed" || e.Status == "Cancelled") &&
        db.Organizations.Any(o => o.Id == e.OrganizationId && o.Active && o.IsNgo));

    private IQueryable<Complaint> Eligible(Organization o) => db.Complaints.Where(Complaint.Public)
        .Where(c => c.OrganizationId == o.Id && c.Severity < 4 && c.Status != "VerifiedResolved" &&
            (o.AreaId == null || c.AreaId == o.AreaId) &&
            db.Categories.Any(k => k.Id == c.CategoryId && k.Active && k.NgoAllowed &&
                (o.Qualified || k.Name == "Garbage and solid waste" || k.Name == "Parks and public spaces")));

    private IQueryable<EventCard> Cards(IQueryable<VolunteerEvent> events) =>
        from e in events.AsNoTracking()
        join o in db.Organizations on e.OrganizationId equals o.Id
        join a in db.Areas on e.AreaId equals a.Id
        join c in db.Complaints.Where(Complaint.Public) on e.ComplaintId equals c.Id into links
        from c in links.DefaultIfEmpty()
        select new EventCard(e, o.Name, a.Name, db.Registrations.Count(r => r.VolunteerEventId == e.Id),
            c == null ? null : c.TrackingId, c == null ? null : c.Status);

    [HttpGet]
    public Task<IActionResult> Index(string? q, int? area, DateTime? date, string? status) =>
        ListEvents(Published(), "Public", q, area, date, status);

    [Authorize(Roles="Admin"), HttpGet("/Admin/VolunteerEvents")]
    public Task<IActionResult> Moderate(int? ngo, int? area, DateTime? date, string? status) =>
        ListEvents(db.VolunteerEvents.Where(e => ngo == null || e.OrganizationId == ngo), "Admin", null, area, date, status);

    private async Task<IActionResult> ListEvents(IQueryable<VolunteerEvent> events, string mode, string? q, int? area, DateTime? date, string? status)
    {
        if (!string.IsNullOrWhiteSpace(q)) events = events.Where(e => e.Title.Contains(q) ||
            db.Areas.Any(a => a.Id == e.AreaId && a.Name.Contains(q)));
        if (area != null) events = events.Where(e => e.AreaId == area);
        if (date != null) events = events.Where(e => e.StartsAt.Date == date.Value.Date);
        if (status == "Upcoming") events = events.Where(e => e.Status == "Approved" && e.StartsAt > DateTime.UtcNow);
        else if (status != null) events = events.Where(e => e.Status == status);
        ViewBag.Mode = mode;
        ViewBag.Areas = await db.Areas.OrderBy(a => a.Name).ToListAsync();
        if (mode == "Admin") ViewBag.Ngos = await db.Organizations.Where(o => o.IsNgo).OrderBy(o => o.Name).ToListAsync();
        var cards = await Cards(events.OrderBy(e => e.StartsAt < DateTime.UtcNow).ThenBy(e => e.StartsAt)).ToListAsync();
        ViewBag.Covers = cards.Where(c => System.IO.File.Exists(CoverPath(c.Event.Id))).Select(c => c.Event.Id).ToHashSet();
        return View("Index", cards);
    }

    [HttpGet]
    public async Task<IActionResult> Details(int id)
    {
        var card = await Cards(Published().Where(e => e.Id == id)).SingleOrDefaultAsync();
        if (card == null) return NotFound();
        ViewBag.Covers = System.IO.File.Exists(CoverPath(id)) ? new HashSet<int> { id } : new HashSet<int>();
        ViewBag.Joined = await db.Registrations.AnyAsync(r => r.UserId == civic.UserId && r.VolunteerEventId == id);
        return View(card);
    }

    // Every seat, capacity and lifecycle change takes the same event lock until commit.
    private Task<VolunteerEvent?> Lock(int id) => db.VolunteerEvents
        .FromSqlInterpolated($"SELECT * FROM [VolunteerEvents] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
        .SingleOrDefaultAsync();

    [Authorize(Roles="Citizen"), HttpPost]
    public async Task<IActionResult> Join(int id) => await Register(id, true);

    [Authorize(Roles="Citizen"), HttpPost]
    public async Task<IActionResult> Leave(int id) => await Register(id, false);

    private async Task<IActionResult> Register(int id, bool join)
    {
        if ((await civic.Me()).Suspended) return Forbid();
        await using var tx = await db.Database.BeginTransactionAsync();
        var e = await Lock(id);
        if (e == null || !await Published().AnyAsync(x => x.Id == id)) return NotFound();
        var seats = db.Registrations.Where(r => r.VolunteerEventId == id);
        var seat = await seats.SingleOrDefaultAsync(r => r.UserId == civic.UserId);
        if (e.Status != "Approved" || e.StartsAt <= DateTime.UtcNow)
            TempData["Message"] = "Registration has closed.";
        else if (join && seat == null && await seats.CountAsync() >= e.Capacity)
            TempData["Message"] = "This event is full.";
        else if (join == (seat != null))
            TempData["Message"] = join ? "You already joined this event." : "You are not registered.";
        else
        {
            if (join) db.Registrations.Add(new Registration { VolunteerEventId = id, UserId = civic.UserId });
            else db.Registrations.Remove(seat!);
            TempData["Message"] = join ? "Your place is confirmed." : "Your place has been released.";
            await db.SaveChangesAsync();
        }
        await tx.CommitAsync();
        return RedirectToAction(nameof(Details), new { id });
    }

    [Authorize(Roles="NgoRepresentative"), HttpGet("/Ngo/Events")]
    public async Task<IActionResult> Manage()
    {
        var team = await Team();
        if (team == null) return Forbid();
        var own = db.VolunteerEvents.Where(e => e.OrganizationId == team.Id);
        ViewBag.Participants = (await (from r in db.Registrations
            join p in db.Profiles on r.UserId equals p.Id
            where own.Any(e => e.Id == r.VolunteerEventId)
            orderby r.CreatedAt
            select new Participant(r.VolunteerEventId, p.Name, r.CreatedAt)).ToListAsync()).ToLookup(p => p.EventId);
        return await ListEvents(own, "Manager", null, null, null, null);
    }

    public record Participant(int EventId, string Name, DateTime Registered);

    [Authorize(Roles="NgoRepresentative"), HttpGet("/Ngo/Events/Create"), HttpGet("/Ngo/Events/Edit/{id:int}")]
    public async Task<IActionResult> Edit(int? id)
    {
        var team = await Team();
        if (team == null) return Forbid();
        if (id == null) return await Editor(team, null, new EventForm { AreaId = team.AreaId ?? 0, Capacity = 10,
            StartsAt = DateTime.UtcNow.Date.AddDays(1).AddHours(9), EndsAt = DateTime.UtcNow.Date.AddDays(1).AddHours(11) });
        var e = await db.VolunteerEvents.SingleOrDefaultAsync(x => x.Id == id && x.OrganizationId == team.Id);
        if (e == null || !Editable(e)) return NotFound();
        return await Editor(team, id, EventForm.Read(e));
    }

    private static bool Editable(VolunteerEvent e) => e.StartsAt > DateTime.UtcNow && e.Status is "Pending" or "Approved" or "Rejected";

    private async Task<IActionResult> Editor(Organization team, int? id, EventForm form)
    {
        ViewBag.EventId = id;
        ViewBag.Areas = await db.Areas.Where(a => a.Active && (team.AreaId == null || a.Id == team.AreaId)).ToListAsync();
        ViewBag.Issues = await Eligible(team).ToListAsync();
        return View("Edit", form);
    }

    [Authorize(Roles="NgoRepresentative"), HttpPost("/Ngo/Events/Create"), HttpPost("/Ngo/Events/Edit/{id:int}")]
    public async Task<IActionResult> Save(int? id, EventForm form)
    {
        var team = await Team();
        if (team == null) return Forbid();
        await using var tx = await db.Database.BeginTransactionAsync();
        var e = id.HasValue ? await Lock(id.Value) : new VolunteerEvent { OrganizationId = team.Id };
        if (e == null || e.OrganizationId != team.Id || (id != null && !Editable(e))) return NotFound();
        if (form.StartsAt <= DateTime.UtcNow || form.EndsAt <= form.StartsAt)
            ModelState.AddModelError("", "Start in the future and end after the start time.");
        if (!EventForm.Activities.Contains(form.Activity))
            ModelState.AddModelError("", "Choose a permitted activity.");
        if (!await ValidLink(team, form.AreaId, form.ComplaintId))
            ModelState.AddModelError("", "Choose an active neighborhood and an eligible assignment in that neighborhood.");
        if (id != null && form.Capacity < await db.Registrations.CountAsync(r => r.VolunteerEventId == id))
            ModelState.AddModelError("", "Capacity cannot be smaller than the number registered.");
        if (!ModelState.IsValid) return await Editor(team, id, form);
        string? upload = null;
        if (form.Cover != null)
        {
            try { upload = await civic.Upload(form.Cover); }
            catch (ValidationException ex)
            {
                ModelState.AddModelError(nameof(form.Cover), ex.Message);
                return await Editor(team, id, form);
            }
        }
        form.Apply(e);
        if (id == null) db.VolunteerEvents.Add(e);
        else await InformParticipants(e, "Updated and awaiting review");
        await civic.Admins($"Review volunteer event: {e.Title}", "/Admin/VolunteerEvents");
        await db.SaveChangesAsync();
        civic.Audit($"Submitted volunteer event #{e.Id} for review");
        await db.SaveChangesAsync();
        if (upload != null)
        {
            Directory.CreateDirectory(Path.Combine(civic.Storage, "Volunteer"));
            System.IO.File.Move(Path.Combine(civic.Storage, upload), CoverPath(e.Id), true);
        }
        await tx.CommitAsync();
        TempData["Message"] = "Submitted for safety review.";
        return Redirect("/Ngo/Events");
    }

    private async Task<bool> ValidLink(Organization team, int area, int? complaint) =>
        (team.AreaId == null || team.AreaId == area) && await db.Areas.AnyAsync(a => a.Active && a.Id == area) &&
        (complaint == null || await Eligible(team).AnyAsync(c => c.Id == complaint && c.AreaId == area));

    private async Task InformParticipants(VolunteerEvent e, string message)
    {
        foreach (var user in await db.Registrations.Where(r => r.VolunteerEventId == e.Id).Select(r => r.UserId).ToListAsync())
            civic.Notify(user, $"{e.Title} · {message}", e.Status is "Pending" or "Rejected" or "Withdrawn" ? "/Dashboard?tab=My%20events" : $"/Volunteer/Details/{e.Id}");
    }

    [Authorize(Roles="Admin"), HttpPost("/Admin/VolunteerEvents/{id:int}")]
    public Task<IActionResult> Review(int id, string decision, string? reason) => Change(id, decision, reason, true);

    [Authorize(Roles="NgoRepresentative"), HttpPost("/Ngo/Events/{id:int}")]
    public Task<IActionResult> Update(int id, string decision) => Change(id, decision, null, false);

    private async Task<IActionResult> Change(int id, string decision, string? reason, bool admin)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        var e = await Lock(id);
        if (e == null || (!admin && (await Team())?.Id != e.OrganizationId)) return NotFound();
        var team = await db.Organizations.SingleAsync(o => o.Id == e.OrganizationId);
        bool valid = decision switch {
            "Approved" => admin && e.Status == "Pending" && e.StartsAt > DateTime.UtcNow && team.Active && team.IsNgo &&
                await ValidLink(team, e.AreaId, e.ComplaintId),
            "Rejected" => admin && e.Status == "Pending",
            "Cancelled" => e.Status == "Approved",
            "Withdrawn" => !admin && e.Status == "Pending",
            "Completed" => !admin && e.Status == "Approved" && e.EndsAt <= DateTime.UtcNow,
            _ => false
        };
        if (!valid || (admin && decision != "Approved" && string.IsNullOrWhiteSpace(reason)))
        {
            TempData["Message"] = "Check eligibility and schedule. Rejection and cancellation require a reason from the moderator.";
            return Redirect(admin ? "/Admin/VolunteerEvents" : "/Ngo/Events");
        }
        e.Status = decision;
        civic.Audit($"Event #{id} {decision} {reason}");
        if (admin)
            foreach (var user in await db.Profiles.Where(p => p.OrganizationId == team.Id).Select(p => p.Id).ToListAsync())
                civic.Notify(user, $"{e.Title} · {decision} {reason}", "/Ngo/Events");
        await InformParticipants(e, decision);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        TempData["Message"] = $"Event {decision.ToLowerInvariant()}.";
        return Redirect(admin ? "/Admin/VolunteerEvents" : "/Ngo/Events");
    }
}


