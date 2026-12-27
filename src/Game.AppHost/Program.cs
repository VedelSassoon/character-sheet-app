var builder = DistributedApplication.CreateBuilder(args);

var api = builder.AddDotnetProject("api", "../Game.Api/Game.Api.csproj");
var web = builder.AddViteApp("web", "../web");

builder.AddDotnetProject("bff", "../Game.Bff/Game.Bff.csproj")
    .WithReference(api)
    .WithEnvironment("WebClient__DevServerUrl", web.GetEndpoint("http"))
    .WaitFor(web)
    .WithExternalHttpEndpoints();

builder.Build().Run();
