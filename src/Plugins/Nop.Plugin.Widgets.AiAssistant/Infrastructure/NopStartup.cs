using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Nop.Core.Infrastructure;
using Nop.Plugin.Widgets.AiAssistant.Services;

namespace Nop.Plugin.Widgets.AiAssistant.Infrastructure;

public class NopStartup : INopStartup
{
    public void ConfigureServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddHttpClient(AiAssistantDefaults.HttpClientName, client => client.Timeout = TimeSpan.FromSeconds(60));
        services.AddScoped<AiAssistantService>();
        services.AddScoped<ArcadeService>();
    }

    public void Configure(IApplicationBuilder application)
    {
    }

    public int Order => 3000;
}
