using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;

namespace VisitsApi.Services
{
    /// <summary>appsettings.json -> "AdminProtection" bölümü.</summary>
    public class AdminProtectionOptions
    {
        /// <summary>false = admin sayfası herkese açık (demo). true = şifre ister.</summary>
        public bool Enabled { get; set; } = false;

        public string Password { get; set; } = "";
    }

    public static class AdminAccess
    {
        public const string Scheme = "AdminAuth";
        public const string Policy = "AdminOnly";
        public const string RoleClaim = "role";

        /// <summary>Koruma kapalıysa herkes admin sayılır.</summary>
        public static async Task<bool> IsAdminAsync(HttpContext http, AdminProtectionOptions options)
        {
            if (!options.Enabled)
                return true;

            var result = await http.AuthenticateAsync(Scheme);

            return result.Succeeded &&
                   result.Principal != null &&
                   result.Principal.HasClaim(RoleClaim, "Admin");
        }

        public static bool PasswordMatches(string expected, string? given)
        {
            if (string.IsNullOrEmpty(expected) || given is null)
                return false;

            var a = SHA256.HashData(Encoding.UTF8.GetBytes(expected));
            var b = SHA256.HashData(Encoding.UTF8.GetBytes(given));

            return CryptographicOperations.FixedTimeEquals(a, b);
        }
    }
}
