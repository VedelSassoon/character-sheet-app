using ArchUnitNET.Domain;
using ArchUnitNET.Fluent;
using ArchUnitNET.Loader;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using Assembly = System.Reflection.Assembly;

namespace Game.ArchitectureTests;

/// <summary>Type-level layer rules from docs/architecture/overview.md.</summary>
public sealed class LayerRulesTests
{
    private const string EfCore = @"^Microsoft\.EntityFrameworkCore(\.|$)";
    private const string AspNetCore = @"^(Microsoft\.AspNetCore|FastEndpoints)(\.|$)";

    private static readonly Architecture Architecture = new ArchLoader()
        .LoadAssemblies(
            Assembly.Load("Game.Domain"),
            Assembly.Load("Game.Application"),
            Assembly.Load("Game.Infrastructure"),
            Assembly.Load("Game.Api"),
            Assembly.Load("Game.Bff"))
        .Build();

    [Theory]
    [InlineData("Game.Domain", @"^Game\.(Application|Infrastructure|Api|Bff|ServiceDefaults)(\.|$)")]
    [InlineData("Game.Domain", EfCore)]
    [InlineData("Game.Domain", AspNetCore)]
    [InlineData("Game.Application", @"^Game\.(Infrastructure|Api|Bff|ServiceDefaults)(\.|$)")]
    [InlineData("Game.Application", EfCore)]
    [InlineData("Game.Application", AspNetCore)]
    [InlineData("Game.Infrastructure", @"^Game\.(Api|Bff|ServiceDefaults)(\.|$)")]
    [InlineData("Game.Api", EfCore)]
    [InlineData("Game.Bff", @"^Game\.(Domain|Application|Infrastructure|Api)(\.|$)")]
    [InlineData("Game.Bff", EfCore)]
    public void Layer_does_not_depend_on(string assembly, string forbiddenNamespace)
    {
        var rule = Types().That().ResideInAssemblyMatching($@"^{assembly.Replace(".", @"\.", StringComparison.Ordinal)}(,|$)")
            .Should().NotDependOnAny(Types(true).That().ResideInNamespaceMatching(forbiddenNamespace));

        var violations = rule.Evaluate(Architecture).Where(result => !result.Passed).Select(result => result.Description);

        Assert.Empty(violations);
    }
}
