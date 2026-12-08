using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using VisitsApi.Data;
using VisitsApi.Models;
using VisitsApi.Services;

namespace VisitsApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DoctorsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly PasswordHasher<Doctor> _hasher = new();

        public DoctorsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetDoctors()
        {
            var doctors = await _context.Doctors
                .Select(d => new
                {
                    d.Id,
                    d.FullName,
                    d.Email,
                    d.PhoneNumber,
                    d.Specialty,
                    d.Description,
                    d.ImageUrl,
                    d.IsAvailable
                })
                .ToListAsync();

            return Ok(doctors);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetDoctor(int id)
        {
            var doctor = await _context.Doctors.FindAsync(id);

            if (doctor == null)
                return NotFound();

            return Ok(new
            {
                doctor.Id,
                doctor.FullName,
                doctor.Email,
                doctor.PhoneNumber,
                doctor.Specialty,
                doctor.Description,
                doctor.ImageUrl,
                doctor.IsAvailable
            });
        }

        [HttpPost]
        [Authorize(Policy = AdminAccess.Policy)]
        public async Task<IActionResult> CreateDoctor(CreateDoctorDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.FullName) ||
                string.IsNullOrWhiteSpace(dto.Email) ||
                string.IsNullOrWhiteSpace(dto.Password))
            {
                return BadRequest(new
                {
                    message = "Name, email and password are required."
                });
            }

            if (dto.Password.Length < 8)
            {
                return BadRequest(new
                {
                    message = "Password must be at least 8 characters."
                });
            }

            var email = dto.Email.Trim().ToLower();

            if (!email.Contains('@'))
                return BadRequest(new { message = "Email is not valid." });

            if (await _context.Doctors.AnyAsync(d => d.Email == email))
                return Conflict(new { message = "Email already exists." });

            var doctor = new Doctor
            {
                FullName = dto.FullName.Trim(),
                Email = email,
                PhoneNumber = dto.PhoneNumber ?? "",
                Specialty = dto.Specialty ?? "",
                Description = dto.Description ?? "",
                ImageUrl = dto.ImageUrl ?? "",
                IsAvailable = true
            };

            doctor.PasswordHash =
                _hasher.HashPassword(doctor, dto.Password);

            _context.Doctors.Add(doctor);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                doctor.Id,
                doctor.FullName,
                doctor.Email,
                doctor.Specialty
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(DoctorLoginDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Email) ||
                string.IsNullOrWhiteSpace(dto.Password))
            {
                return BadRequest(new
                {
                    message = "Email and password are required."
                });
            }

            var email = dto.Email.Trim().ToLower();

            var doctor = await _context.Doctors
                .FirstOrDefaultAsync(d => d.Email == email);

            if (doctor == null)
            {
                await Task.Delay(400);
                return Unauthorized(new { message = "Invalid email or password." });
            }

            var result = _hasher.VerifyHashedPassword(
                doctor,
                doctor.PasswordHash,
                dto.Password
            );

            if (result == PasswordVerificationResult.Failed)
            {
                await Task.Delay(400);
                return Unauthorized(new { message = "Invalid email or password." });
            }

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, doctor.Id.ToString()),
                new Claim(ClaimTypes.Name, doctor.FullName),
                new Claim(ClaimTypes.Email, doctor.Email),
                new Claim("doctorId", doctor.Id.ToString())
            };

            var identity = new ClaimsIdentity(
                claims,
                CookieAuthenticationDefaults.AuthenticationScheme
            );

            var principal = new ClaimsPrincipal(identity);

            await HttpContext.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                principal
            );

            return Ok(new
            {
                doctor.Id,
                doctor.FullName,
                doctor.Email,
                doctor.Specialty
            });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(
                CookieAuthenticationDefaults.AuthenticationScheme
            );

            return Ok(new { message = "Logged out successfully." });
        }

        [HttpPut("{id:int}")]
        [Authorize(Policy = AdminAccess.Policy)]
        public async Task<IActionResult> UpdateDoctor(
            int id,
            UpdateDoctorDto dto)
        {
            var doctor = await _context.Doctors.FindAsync(id);

            if (doctor == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(dto.FullName) ||
                string.IsNullOrWhiteSpace(dto.Email))
            {
                return BadRequest(new { message = "Name and email are required." });
            }

            var newEmail = dto.Email.Trim().ToLower();

            if (await _context.Doctors.AnyAsync(d => d.Email == newEmail && d.Id != id))
                return Conflict(new { message = "Email already exists." });

            doctor.FullName = dto.FullName.Trim();
            doctor.Email = newEmail;
            doctor.PhoneNumber = dto.PhoneNumber ?? "";
            doctor.Specialty = dto.Specialty ?? "";
            doctor.Description = dto.Description ?? "";
            doctor.ImageUrl = dto.ImageUrl ?? "";
            doctor.IsAvailable = dto.IsAvailable;

            await _context.SaveChangesAsync();

            return Ok(new { message = "Doctor updated successfully." });
        }

        [HttpDelete("{id:int}")]
        [Authorize(Policy = AdminAccess.Policy)]
        public async Task<IActionResult> DeleteDoctor(int id)
        {
            var doctor = await _context.Doctors.FindAsync(id);

            if (doctor == null)
                return NotFound();

            // Randevular silinmez, sadece doktor bağlantısı kalkar (FK hatasını önler)
            var doctorVisits = await _context.Visits
                .Where(v => v.DoctorId == id)
                .ToListAsync();

            foreach (var visit in doctorVisits)
                visit.DoctorId = null;

            _context.Doctors.Remove(doctor);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Doctor deleted successfully." });
        }
    }

    public class CreateDoctorDto
    {
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
        public string? PhoneNumber { get; set; }
        public string? Specialty { get; set; }
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
    }

    public class DoctorLoginDto
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }

    public class UpdateDoctorDto
    {
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string? PhoneNumber { get; set; }
        public string? Specialty { get; set; }
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public bool IsAvailable { get; set; }
    }
}