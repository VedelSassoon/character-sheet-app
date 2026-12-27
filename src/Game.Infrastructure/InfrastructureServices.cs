using Microsoft.Extensions.DependencyInjection;

namespace Game.Infrastructure;

public static class InfrastructureServices
{
    /// <summary>Registers implementations of the Application interfaces.</summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services) => services;
}
