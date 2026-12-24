using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq.Expressions;
namespace FixMyArea.Models;

public class Profile
{
    public string Avatar { get; set; } = "";
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Language { get; set; } = "";
    public int? AreaId { get; set; }
    public int? OrganizationId { get; set; }
    public bool Alerts { get; set; }
    public bool Suspended { get; set; }
}

public class Area
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public bool Active { get; set; } = true;
}

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Subcategories { get; set; } = "";
    public int Severity { get; set; }
    public bool Active { get; set; } = true;
    public bool NgoAllowed { get; set; }
}

public class Organization
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Code { get; set; } = "";
    public bool Active { get; set; } = true;
    public bool IsNgo { get; set; }
    public bool Qualified { get; set; }
    public int? AreaId { get; set; }
}

public class RoutingRule
{
    [MaxLength(160)] public string Subcategory { get; set; } = "";
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public int OrganizationId { get; set; }
    public int? AreaId { get; set; }
    public int? BackupId { get; set; }
    public bool Active { get; set; } = true;
}

public class Complaint
{
    public int Id { get; set; }
    public string ReporterId { get; set; } = "";
    public string TrackingId { get; set; } = $"FMA-{Guid.NewGuid():N}"[..16].ToUpperInvariant();
    public string Description { get; set; } = "";
    public string Subcategory { get; set; } = "";
    public string Address { get; set; } = "";
    public string Status { get; set; } = "PendingApproval";
    public string RejectionReason { get; set; } = "";
    public string Photo { get; set; } = "";
    public int AreaId { get; set; }
    public int CategoryId { get; set; }
    public int Severity { get; set; }
    public int SupportCount { get; set; }
    public int ConfirmationCount { get; set; }
    public int? OrganizationId { get; set; }
    public int? PreviousComplaintId { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public bool Anonymous { get; set; }
    public bool Overdue { get; set; }
    public bool Escalated { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ApprovedAt { get; set; }
    public DateTime? DueAt { get; set; }
    public DateTime? AcknowledgedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    [Timestamp] public byte[] Version { get; set; } = [];
    public static Expression<Func<Complaint,bool>> Public => x => x.ApprovedAt != null;
    [NotMapped] public bool IsPublic => ApprovedAt.HasValue;
    [NotMapped] public double Score => 20 * Severity + .4 * Math.Clamp(SupportCount,0,50) + Math.Clamp(((ResolvedAt ?? DateTime.UtcNow) - CreatedAt).Days,0,20);
    [NotMapped] public string Priority => Severity == 4 ? "Critical" : Score >= 70 ? "High" : Score >= 45 ? "Medium" : "Low";
}

public class ActivityLog
{
    public int Id { get; set; }
    public int ComplaintId { get; set; }
    public string UserId { get; set; } = "";
    public string Message { get; set; } = "";
    public bool Private { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Interaction
{
    public int Id { get; set; }
    public int ComplaintId { get; set; }
    public string UserId { get; set; } = "";
    public string Kind { get; set; } = "";
    public string Text { get; set; } = "";
    public int? EvidenceId { get; set; }
    public int Rating { get; set; }
    public bool Hidden { get; set; }
    public bool Handled { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Evidence
{
    public int Id { get; set; }
    public int ComplaintId { get; set; }
    public string Photo { get; set; } = "";
    public string Description { get; set; } = "";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public bool Approved { get; set; }
    public bool Rejected { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Intervention
{
    public int Id { get; set; }
    public int ComplaintId { get; set; }
    public string Kind { get; set; } = "";
    public string Reason { get; set; } = "";
    public string Decision { get; set; } = "";
    public int? OrganizationId { get; set; }
    public DateTime? ProposedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Application
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Type { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Description { get; set; } = "";
    public string Document { get; set; } = "";
    public string Status { get; set; } = "Pending";
    public string Reason { get; set; } = "";
    public int AreaId { get; set; }
    public int? OrganizationId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VolunteerEvent
{
    public int Id { get; set; }
    public int OrganizationId { get; set; }
    public int AreaId { get; set; }
    public int? ComplaintId { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Location { get; set; } = "";
    public string Safety { get; set; } = "";
    public string Status { get; set; } = "Pending";
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public int Capacity { get; set; }
}

public class Registration
{
    public int Id { get; set; }
    public int VolunteerEventId { get; set; }
    public string UserId { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Notice
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string Message { get; set; } = "";
    public string Url { get; set; } = "";
    public bool Read { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class AuditLog
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string Action { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

