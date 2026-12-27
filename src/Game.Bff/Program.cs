using Game.ServiceDefaults;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults();
builder.Services.AddHttpForwarder();

var app = builder.Build();

var devServerUrl = app.Environment.IsDevelopment() ? app.Configuration["WebClient:DevServerUrl"] : null;

app.MapLiveness();

// Without a session these return 401, never a redirect or the web client's HTML.
// Sign-in and forwarding to the API replace this.
app.Map("/api/{**path}", () => TypedResults.Unauthorized());
app.Map("/bff/{**path}", () => TypedResults.Unauthorized());

if (devServerUrl is not null)
{
    // The Vite dev server injects inline styles, so the CSP applies only to the built client.
    app.MapForwarder("/{**path}", devServerUrl);
}
else
{
    app.Use((context, next) =>
    {
        context.Response.Headers.ContentSecurityPolicy = "default-src 'self'";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        return next(context);
    });
    app.UseStaticFiles();
    app.MapFallbackToFile("index.html");
}

app.Run();
