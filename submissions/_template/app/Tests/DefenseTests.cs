using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using System.Reflection;
using FixMyArea.Controllers;
using FixMyArea.Data;

namespace FixMyArea.Tests;

public class DefenseTests
{
    public static IEnumerable<object[]> Mutations()
    {
        var controllers = typeof(AccountController).Assembly.GetTypes()
            .Where(t=>typeof(Controller).IsAssignableFrom(t) && !t.IsAbstract);
        foreach(var controller in controllers)
            foreach(var method in controller.GetMethods(BindingFlags.Instance|BindingFlags.DeclaredOnly|BindingFlags.Public))
                if(method.GetCustomAttributes<HttpPostAttribute>().Any())
                    yield return new object[]{controller,method.Name};
    }

    [Theory,MemberData(nameof(Mutations))]
    public void WritesRequireAuthorizationAndDoNotOptOutOfForgeryChecks(Type controller,string name)
    {
        var actions=controller.GetMethods().Where(m=>m.Name==name && m.IsDefined(typeof(HttpPostAttribute)));
        foreach(var action in actions){
            var attributes=controller.GetCustomAttributes().Concat(action.GetCustomAttributes()).ToList();
            Assert.DoesNotContain(attributes,a=>a is IgnoreAntiforgeryTokenAttribute);
            if(attributes.Any(a=>a is AllowAnonymousAttribute)){
                Assert.Equal(typeof(AccountController),controller);
                Assert.Contains(name,new[]{"Login","AdminLogin","Register","Logout"});
            }else Assert.Contains(attributes,a=>a is AuthorizeAttribute);
        }
    }

    [Fact]
    public void RegistrationDoesNotAcceptPrivilegeFields()
    {
        var properties=typeof(Signup).GetProperties().Select(p=>p.Name);
        Assert.Empty(properties.Intersect(new[]{"Id","Role","Roles","Suspended","OrganizationId","IsAdmin","PasswordHash"}));
    }

    [Fact]
    public void DepartmentCredentialsAreNeverEmbeddedInTheBootstrapType()
    {
        Assert.DoesNotContain(typeof(Bootstrap).GetFields(BindingFlags.Static|BindingFlags.NonPublic|BindingFlags.Public),
            f=>f.IsLiteral && f.Name.Contains("Password",StringComparison.OrdinalIgnoreCase));
    }
}

