using Microsoft.Extensions.DependencyInjection;

namespace Game.Application;

public static class ApplicationServices
{
    /// <summary>Registers use cases and the authorization service.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services) => services;
}
