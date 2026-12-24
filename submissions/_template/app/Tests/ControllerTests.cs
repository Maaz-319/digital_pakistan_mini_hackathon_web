using System.ComponentModel.DataAnnotations;
using System.Reflection;
using FixMyArea.Controllers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace FixMyArea.Tests;

public class ControllerTests
{
    [Theory]
    [InlineData(typeof(AdminRepairsController), "Admin")]
    [InlineData(typeof(AdminAccountsController), "Admin")]
    [InlineData(typeof(DashboardController), "Citizen")]
    [InlineData(typeof(DepartmentController), "DepartmentOfficer,NgoRepresentative")]
    public void ControllerRolesAreRestricted(Type controller, string roles)
    {
        Assert.Equal(roles, controller.GetCustomAttribute<AuthorizeAttribute>()?.Roles);
        Assert.Null(controller.GetCustomAttribute<AllowAnonymousAttribute>());
        Assert.DoesNotContain(controller.GetMethods(), m => m.IsDefined(typeof(AllowAnonymousAttribute)));
    }

    [Theory]
    [InlineData("Create", 2, "Citizen")]
    [InlineData("Drafts", 1, "Citizen")]
    [InlineData("Nearby", 1, "Citizen")]
    [InlineData("Interact", 1, "Citizen,DepartmentOfficer,NgoRepresentative")]
    public void ComplaintActionsRequireExpectedRoles(string name, int count, string roles)
    {
        var actions = typeof(ComplaintsController).GetMethods().Where(m => m.Name == name).ToArray();
        Assert.Equal(count, actions.Length);
        foreach (var action in actions)
        {
            Assert.Null(action.GetCustomAttribute<AllowAnonymousAttribute>());
            Assert.Equal(roles, action.GetCustomAttribute<AuthorizeAttribute>()?.Roles);
        }
    }

    [Fact]
    public void DetailsAllowsVisitorsAndInteractionRequiresPost()
    {
        var controller = typeof(ComplaintsController);
        var details = controller.GetMethod("Details")!;
        Assert.True(details.IsDefined(typeof(AllowAnonymousAttribute)));
        Assert.True(details.IsDefined(typeof(HttpGetAttribute)));
        Assert.True(controller.GetMethod("Interact")!.IsDefined(typeof(HttpPostAttribute)));
        Assert.True(controller.GetMethod("Create", [typeof(ReportInput)])!.IsDefined(typeof(HttpPostAttribute)));
    }

    private static string[] InvalidFields(object input)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(input, new ValidationContext(input), results, true);
        return results.SelectMany(r => r.MemberNames).Order().ToArray();
    }

    [Fact]
    public void EmptyReportRequiresCompleteLocationCategoryPhotoAndDescription()
    {
        Assert.Equal(["AreaId", "CategoryId", "Description", "Latitude", "Longitude", "Photo"],
            InvalidFields(new ReportInput()));
    }

    [Fact]
    public void ReportTextLimitsAndCoordinateBoundaries()
    {
        var input = new ReportInput { AreaId = 1, CategoryId = 1, Description = new string('x', 2000),
            Address = new string('y', 250), Latitude = -90, Longitude = 180,
            Photo = new FormFile(Stream.Null, 0, 0, "Photo", "test.png") };
        Assert.Empty(InvalidFields(input));
        input.Address += "y";
        input.Description += "x";
        Assert.Equal(["Address", "Description"], InvalidFields(input));
    }

    [Fact]
    public void RejectsFractionalCoordinatesOutsideGeographicBounds()
    {
        var input = new ReportInput { AreaId = 1, CategoryId = 1, Description = "Broken pavement",
            Photo = new FormFile(Stream.Null, 0, 0, "Photo", "test.png") };
        input.Latitude = -90.1;
        input.Longitude = 180.1;
        Assert.Equal(["Latitude", "Longitude"], InvalidFields(input));
    }

    [Fact]
    public void SignupRejectsInvalidEmailAndPasswordMismatch()
    {
        var form = new Signup { Name = "Resident", Email = "invalid", AreaId = 1,
            Password = "Example1!", Confirm = "Different1!" };
        Assert.Equal(["Confirm", "Email"], InvalidFields(form));
    }

    [Fact]
    public void OfficialRequestAllowsOnlyNgoAndRejectsGovernmentDepartment()
    {
        var form = new OfficialRequest
        {
            Representative = "Coordinator",
            Name = "Clean Lahore NGO",
            Type = "Department",
            Email = "ngo@example.invalid",
            Phone = "03001234567",
            Description = "Park cleanup group",
            Capabilities = "Litter collection",
            AreaId = 1,
            Categories = [11]
        };
        Assert.Equal(["Type"], InvalidFields(form));
        form.Type = "NGO";
        Assert.Empty(InvalidFields(form));
    }

    [Fact]
    public void AdminLoginRouteAllowsAnonymousGetAndPost()
    {
        var controller = typeof(AccountController);
        var get = controller.GetMethod("AdminLogin", [typeof(string)])!;
        var post = controller.GetMethod("AdminLogin", [typeof(AdminLoginForm)])!;
        Assert.True(get.IsDefined(typeof(AllowAnonymousAttribute)));
        Assert.True(get.IsDefined(typeof(HttpGetAttribute)));
        Assert.True(post.IsDefined(typeof(AllowAnonymousAttribute)));
        Assert.True(post.IsDefined(typeof(HttpPostAttribute)));
    }

    [Theory]
    [InlineData(91, 0)]
    [InlineData(0, -181)]
    [InlineData(double.NaN, 1)]
    [InlineData(1, double.PositiveInfinity)]
    public async Task InvalidCoordinatesStopBeforeQuery(double lat, double lng)
    {
        var controller = new ComplaintsController(null!, null!);
        Assert.IsType<BadRequestResult>(await controller.Nearby(1, 1, lat, lng));
    }

    [Fact]
    public async Task OversizedCommentAndBindingErrorsStopBeforeWrite()
    {
        var controller = new ComplaintsController(null!, null!);
        Assert.IsType<BadRequestResult>(await controller.Interact(1, "Comment", new string('x', 1001), null));
        controller.ModelState.AddModelError("rating", "Invalid integer");
        Assert.IsType<BadRequestResult>(await controller.Interact(1, "Rate", null, null));
    }

    [Theory]
    [InlineData("../file.jpg")]
    [InlineData("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz.jpg")]
    [InlineData("0123456789abcdef0123456789abcdef.png")]
    public async Task MalformedMediaKeysAreRejectedBeforeLookup(string key)
    {
        Assert.IsType<NotFoundResult>(await new MediaController(null!, null!).Show(key));
    }
}

