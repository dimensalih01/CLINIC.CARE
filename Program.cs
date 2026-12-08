using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using VisitsApi.Data;
using VisitsApi.Models;
using VisitsApi.Services;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------
// Database
// ---------------------------------------------------------------
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("Default")
        ?? "Data Source=visits.db"));

// ---------------------------------------------------------------
// Admin koruması (appsettings.json -> AdminProtection)
// Enabled=false : admin sayfası herkese açık (demo)
// Enabled=true  : admin şifresi gerekir
// ---------------------------------------------------------------
var adminOptions =
    builder.Configuration.GetSection("AdminProtection")
        .Get<AdminProtectionOptions>()
    ?? new AdminProtectionOptions();

builder.Services.AddSingleton(adminOptions);

// ---------------------------------------------------------------
// Authentication: doktor çerezi + admin çerezi (ayrı)
// ---------------------------------------------------------------
void ConfigureCookie(CookieAuthenticationOptions options, string cookieName)
{
    options.Cookie.Name = cookieName;
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = true;

    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = 401;
        return Task.CompletedTask;
    };

    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = 403;
        return Task.CompletedTask;
    };
}

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(CookieAuthenticationDefaults.AuthenticationScheme,
        options => ConfigureCookie(options, "ClinicDoctorAuth"))
    .AddCookie(AdminAccess.Scheme,
        options => ConfigureCookie(options, "ClinicAdminAuth"));

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(AdminAccess.Policy, policy =>
    {
        policy.AddAuthenticationSchemes(AdminAccess.Scheme);
        policy.RequireAssertion(ctx =>
            !adminOptions.Enabled ||
            ctx.User.HasClaim(AdminAccess.RoleClaim, "Admin"));
    });
});

builder.Services.AddControllers();

var app = builder.Build();

if (adminOptions.Enabled && string.IsNullOrWhiteSpace(adminOptions.Password))
{
    app.Logger.LogWarning(
        "AdminProtection is enabled but Password is empty. Nobody can log in as admin.");
}

// ---------------------------------------------------------------
// Database migration + demo verisi
// ---------------------------------------------------------------
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
    await DemoSeeder.EnsureSeedAsync(db);
}

app.UseDefaultFiles();   // wwwroot/index.html
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

var validStatuses = new[] { "Pending", "Confirmed", "Completed", "Cancelled" };

// Visit -> JSON (doktorun sadece adı döner, şifre/e-posta asla)
static object ToView(Visit v, string? doctorName = null) => new
{
    v.Id,
    v.DoctorId,
    v.PatientName,
    v.PhoneNumber,
    v.AppointmentDate,
    v.AppointmentTime,
    v.Notes,
    v.Status,
    v.CreatedAt,
    Doctor = doctorName ?? ""
};

// ---------------------------------------------------------------
// ADMIN: giriş / çıkış / durum / demo sıfırlama
// ---------------------------------------------------------------
app.MapGet("/api/admin/status", async (
    HttpContext http,
    AdminProtectionOptions opts) =>
{
    var isAdmin = await AdminAccess.IsAdminAsync(http, opts);
    return Results.Ok(new { protectionEnabled = opts.Enabled, isAdmin });
});

app.MapPost("/api/admin/login", async (
    AdminLoginDto dto,
    HttpContext http,
    AdminProtectionOptions opts) =>
{
    if (!opts.Enabled)
        return Results.Ok(new { protectionEnabled = false, isAdmin = true });

    if (!AdminAccess.PasswordMatches(opts.Password, dto.Password))
    {
        await Task.Delay(600); // kaba kuvveti yavaşlat
        return Results.Json(new { message = "Wrong password." }, statusCode: 401);
    }

    var identity = new ClaimsIdentity(
        new[]
        {
            new Claim(ClaimTypes.Name, "admin"),
            new Claim(AdminAccess.RoleClaim, "Admin")
        },
        AdminAccess.Scheme);

    await http.SignInAsync(AdminAccess.Scheme, new ClaimsPrincipal(identity));

    return Results.Ok(new { protectionEnabled = true, isAdmin = true });
});

app.MapPost("/api/admin/logout", async (HttpContext http) =>
{
    await http.SignOutAsync(AdminAccess.Scheme);
    return Results.Ok(new { message = "Logged out." });
});

// Demo verisini sıfırla (tüm doktor/randevuları siler, örnekleri yükler)
app.MapPost("/api/admin/reset", async (AppDbContext db) =>
{
    await DemoSeeder.ResetAsync(db);
    return Results.Ok(new { message = "Demo data has been reset." });
})
.RequireAuthorization(AdminAccess.Policy);

// ---------------------------------------------------------------
// VISITS
// ---------------------------------------------------------------

// GET: tüm randevular (admin)
app.MapGet("/api/visits", async (AppDbContext db) =>
{
    var visits = await db.Visits
        .OrderByDescending(v => v.CreatedAt)
        .Select(v => new
        {
            v.Id,
            v.DoctorId,
            v.PatientName,
            v.PhoneNumber,
            v.AppointmentDate,
            v.AppointmentTime,
            v.Notes,
            v.Status,
            v.CreatedAt,
            Doctor = v.Doctor != null ? v.Doctor.FullName : ""
        })
        .ToListAsync();

    return Results.Ok(visits);
})
.RequireAuthorization(AdminAccess.Policy);

// GET: sadece giriş yapmış doktorun randevuları
app.MapGet("/api/visits/mine", async (
    HttpContext http,
    AppDbContext db) =>
{
    var doctorIdText = http.User.FindFirst("doctorId")?.Value;

    if (!int.TryParse(doctorIdText, out int doctorId))
        return Results.Unauthorized();

    var visits = await db.Visits
        .Where(v => v.DoctorId == doctorId)
        .OrderByDescending(v => v.CreatedAt)
        .Select(v => new
        {
            v.Id,
            v.DoctorId,
            v.PatientName,
            v.PhoneNumber,
            v.AppointmentDate,
            v.AppointmentTime,
            v.Notes,
            v.Status,
            v.CreatedAt
        })
        .ToListAsync();

    return Results.Ok(visits);
})
.RequireAuthorization();

// POST: randevu oluştur (hasta, doktor ve admin sayfaları kullanır)
app.MapPost("/api/visits", async (VisitDto d, AppDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(d.PatientName) ||
        string.IsNullOrWhiteSpace(d.PhoneNumber) ||
        string.IsNullOrWhiteSpace(d.AppointmentDate) ||
        string.IsNullOrWhiteSpace(d.AppointmentTime))
    {
        return Results.BadRequest(new { error = "Required fields are missing" });
    }

    var name = d.PatientName.Trim();
    var phone = d.PhoneNumber.Trim();
    var notes = string.IsNullOrWhiteSpace(d.Notes) ? null : d.Notes.Trim();

    if (name.Length > 100 || phone.Length > 30 || (notes?.Length ?? 0) > 500)
        return Results.BadRequest(new { error = "One of the fields is too long" });

    if (!DateOnly.TryParseExact(
            d.AppointmentDate.Trim(), "yyyy-MM-dd",
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
    {
        return Results.BadRequest(new { error = "Invalid date" });
    }

    if (!TimeOnly.TryParseExact(
            d.AppointmentTime.Trim(), new[] { "HH:mm", "H:mm", "HH:mm:ss" },
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var time))
    {
        return Results.BadRequest(new { error = "Invalid time" });
    }

    // Irak saati (UTC+3) ile bugünden önceki tarihler kabul edilmez
    var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));

    if (date < today)
        return Results.BadRequest(new { error = "The date cannot be in the past" });

    if (!d.DoctorId.HasValue)
        return Results.BadRequest(new { error = "Please select a doctor" });

    var doctorId = d.DoctorId.Value;
    var doctor = await db.Doctors.FindAsync(doctorId);

    if (doctor == null)
        return Results.BadRequest(new { error = "Doctor not found" });

    if (!doctor.IsAvailable)
        return Results.BadRequest(new { error = "This doctor is not available right now" });

    var dateText = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    var timeText = time.ToString("HH:mm", CultureInfo.InvariantCulture);

    var alreadyBooked = await db.Visits.AnyAsync(v =>
        v.DoctorId == doctorId &&
        v.AppointmentDate == dateText &&
        v.AppointmentTime == timeText &&
        v.Status != "Cancelled");

    if (alreadyBooked)
    {
        return Results.Conflict(new
        {
            error = "This time is already booked for the selected doctor. Please choose another time."
        });
    }

    var visit = new Visit
    {
        DoctorId = doctorId,
        PatientName = name,
        PhoneNumber = phone,
        AppointmentDate = dateText,
        AppointmentTime = timeText,
        Notes = notes,
        Status = "Pending",
        CreatedAt = DateTime.UtcNow
    };

    db.Visits.Add(visit);
    await db.SaveChangesAsync();

    return Results.Created($"/api/visits/{visit.Id}", ToView(visit, doctor.FullName));
});

// PUT: durum güncelle
//  - admin (veya koruma kapalıysa herkes): her duruma çevirebilir
//  - giriş yapmış doktor: sadece kendi randevusu
//  - anonim (hasta): sadece "Cancelled"
app.MapPut("/api/visits/{id:int}", async (
    int id,
    VisitUpdateDto dto,
    AppDbContext db,
    HttpContext http,
    AdminProtectionOptions opts) =>
{
    if (string.IsNullOrWhiteSpace(dto.Status))
        return Results.BadRequest(new { error = "Status is required" });

    var status = validStatuses.FirstOrDefault(s =>
        s.Equals(dto.Status.Trim(), StringComparison.OrdinalIgnoreCase));

    if (status == null)
    {
        return Results.BadRequest(new
        {
            error = "Invalid status. Allowed: " + string.Join(", ", validStatuses)
        });
    }

    var visit = await db.Visits.FindAsync(id);

    if (visit == null)
        return Results.NotFound();

    if (await AdminAccess.IsAdminAsync(http, opts))
    {
        // yetkili
    }
    else if (int.TryParse(http.User.FindFirst("doctorId")?.Value, out int doctorId))
    {
        if (visit.DoctorId != doctorId)
            return Results.Forbid();
    }
    else if (status != "Cancelled")
    {
        return Results.Forbid();
    }

    visit.Status = status;
    await db.SaveChangesAsync();

    return Results.Ok(ToView(visit));
});

// DELETE: randevu sil (admin)
app.MapDelete("/api/visits/{id:int}", async (int id, AppDbContext db) =>
{
    var visit = await db.Visits.FindAsync(id);

    if (visit == null)
        return Results.NotFound();

    db.Visits.Remove(visit);
    await db.SaveChangesAsync();

    return Results.Ok();
})
.RequireAuthorization(AdminAccess.Policy);

app.Run();

// DTOs
record VisitDto(
    string PatientName,
    string PhoneNumber,
    string AppointmentDate,
    string AppointmentTime,
    string? Notes,
    int? DoctorId
);

record VisitUpdateDto(string Status);

record AdminLoginDto(string? Password);
