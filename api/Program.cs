using IceRelay.Api.Data;
using IceRelay.Api.Helpers;
using IceRelay.Api.Services;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults(worker => worker.UseMiddleware<HttpResponseHeadersMiddleware>())
    .ConfigureServices(services => services
        .AddSingleton(_ => new ReportRepository())
        .AddSingleton(_ => new WeatherService()))
    .Build();

host.Run();
