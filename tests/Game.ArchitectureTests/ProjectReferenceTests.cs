using System.Xml.Linq;

namespace Game.ArchitectureTests;

/// <summary>Project references are checked as well as types, because the compiler drops references nothing uses yet.</summary>
public sealed class ProjectReferenceTests
{
    private static readonly string Source = Path.Combine(RepositoryRoot(), "src");

    [Theory]
    [InlineData("Game.Domain")]
    [InlineData("Game.Application", "Game.Domain")]
    [InlineData("Game.Infrastructure", "Game.Application")]
    [InlineData("Game.Api", "Game.Application", "Game.Infrastructure", "Game.ServiceDefaults")]
    [InlineData("Game.Bff", "Game.ServiceDefaults")]
    [InlineData("Game.ServiceDefaults")]
    [InlineData("Game.AppHost")]
    public void Project_references_only(string project, params string[] allowed)
    {
        var references = Items(project, "ProjectReference")
            .Select(path => Path.GetFileNameWithoutExtension(path.Replace('\\', '/')));

        Assert.Empty(references.Except(allowed));
    }

    [Fact]
    public void Every_project_has_a_reference_rule()
    {
        var covered = typeof(ProjectReferenceTests).GetMethod(nameof(Project_references_only))!
            .GetCustomAttributes(typeof(InlineDataAttribute), inherit: false)
            .Cast<InlineDataAttribute>()
            .Select(data => (string)data.Data[0]!);
        var projects = Directory.GetFiles(Source, "*.csproj", SearchOption.AllDirectories)
            .Select(path => Path.GetFileNameWithoutExtension(path));

        Assert.Empty(projects.Except(covered));
    }

    [Fact]
    public void Domain_has_no_package_references() => Assert.Empty(Items("Game.Domain", "PackageReference"));

    private static IEnumerable<string> Items(string project, string item) =>
        XDocument.Load(Path.Combine(Source, project, $"{project}.csproj"))
            .Descendants(item)
            .Select(element => element.Attribute("Include")!.Value);

    private static string RepositoryRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "Game.slnx")))
        {
            directory = directory.Parent;
        }

        return directory?.FullName ?? throw new InvalidOperationException("Game.slnx not found above the test output.");
    }
}
