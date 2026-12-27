using FastEndpoints;

namespace Game.Api.Health;

/// <summary>H1. A process check only: it never touches the database.</summary>
public sealed class LivenessEndpoint : EndpointWithoutRequest
{
    public override void Configure()
    {
        Get(ServiceDefaults.ServiceDefaults.LivenessPath);
        AllowAnonymous();
    }

    public override Task HandleAsync(CancellationToken ct) => Send.OkAsync(ct);
}
