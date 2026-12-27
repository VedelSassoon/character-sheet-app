using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Game.Bff.Tests;

public sealed class BffRoutesTests : IDisposable
{
    private const string Shell = "<!doctype html><title>shell</title>";

    private readonly DirectoryInfo _webRoot = Directory.CreateTempSubdirectory("bff-tests-");
    private readonly WebApplicationFactory<Program> _factory;
    private readonly HttpClient _client;

    public BffRoutesTests()
    {
        File.WriteAllText(Path.Combine(_webRoot.FullName, "index.html"), Shell);
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host => host
            .UseEnvironment("Testing")
            .UseWebRoot(_webRoot.FullName));
        _client = _factory.CreateClient(new() { AllowAutoRedirect = false });
    }

    [Fact]
    public async Task H1_Liveness_Anon_Returns200()
    {
        using var response = await GetAsync("/health/live");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/v1/me")]
    [InlineData("/bff/user")]
    public async Task Without_a_session_returns_401_and_not_a_redirect_or_html(string path)
    {
        using var response = await GetAsync(path);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/campaigns")]
    public async Task Client_routes_return_the_web_client_with_security_headers(string path)
    {
        using var response = await GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(Shell, await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        Assert.Equal("default-src 'self'", Assert.Single(response.Headers.GetValues("Content-Security-Policy")));
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
        _webRoot.Delete(recursive: true);
    }

    private Task<HttpResponseMessage> GetAsync(string path) =>
        _client.GetAsync(path, TestContext.Current.CancellationToken);
}
