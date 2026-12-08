using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VisitsApi.Data;
using VisitsApi.Models;

namespace VisitsApi.Services
{
    /// <summary>Demo için sahte doktor ve randevu verileri.</summary>
    public static class DemoSeeder
    {
        public const string DemoEmail = "demo@clinic.com";
        public const string DemoPassword = "Demo1234";

        private static readonly PasswordHasher<Doctor> Hasher = new();

        /// <summary>Veritabanı boşsa örnek veriyi ekler; doluysa sadece demo doktor hesabını garanti eder.</summary>
        public static async Task EnsureSeedAsync(AppDbContext db)
        {
            if (!await db.Doctors.AnyAsync())
            {
                await SeedAllAsync(db);
                return;
            }

            if (!await db.Doctors.AnyAsync(d => d.Email == DemoEmail))
            {
                db.Doctors.Add(NewDoctor(
                    "Dr. Demo Doctor", "General Medicine", DemoEmail, "0750 000 0000",
                    "Demo account for testing."));
                await db.SaveChangesAsync();
            }
        }

        /// <summary>Her şeyi siler ve örnek veriyi baştan yükler.</summary>
        public static async Task ResetAsync(AppDbContext db)
        {
            db.Visits.RemoveRange(await db.Visits.ToListAsync());
            db.Patients.RemoveRange(await db.Patients.ToListAsync());
            db.Doctors.RemoveRange(await db.Doctors.ToListAsync());
            await db.SaveChangesAsync();

            await SeedAllAsync(db);
        }

        private static async Task SeedAllAsync(AppDbContext db)
        {
            var sara = NewDoctor("Dr. Sara Ahmed", "General Medicine", DemoEmail,
                "0750 123 4567", "General practitioner (demo).");
            var ali = NewDoctor("Dr. Ali Mohammed", "Cardiology", "ali@clinic.com",
                "0770 987 6543", "Cardiologist (demo).");
            var dilan = NewDoctor("Dr. Dilan Hama", "Pediatrics", "dilan@clinic.com",
                "0751 555 0102", "Pediatrician (demo).");

            db.Doctors.AddRange(sara, ali, dilan);
            await db.SaveChangesAsync();

            // Irak saati (UTC+3) ile bugün
            var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));

            string D(int offset) =>
                today.AddDays(offset).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

            Visit V(Doctor doc, string name, string phone, int dayOffset,
                    string time, string status, string? notes) => new()
            {
                DoctorId = doc.Id,
                PatientName = name,
                PhoneNumber = phone,
                AppointmentDate = D(dayOffset),
                AppointmentTime = time,
                Status = status,
                Notes = notes,
                CreatedAt = DateTime.UtcNow
            };

            db.Visits.AddRange(
                V(sara,  "Karwan Hassan", "0750 111 2233",  1, "09:00", "Pending",   "General checkup"),
                V(sara,  "Layla Omar",    "0770 222 3344",  1, "10:30", "Confirmed", "Follow-up visit"),
                V(sara,  "Rebin Salih",   "0751 333 4455",  2, "11:00", "Pending",   null),
                V(sara,  "Shirin Ali",    "0750 444 5566", -1, "14:00", "Completed", "Flu symptoms"),
                V(ali,   "Hawre Karim",   "0770 666 7788",  1, "12:00", "Confirmed", "Blood pressure check"),
                V(ali,   "Nian Aziz",     "0750 777 8899",  3, "16:00", "Pending",   null),
                V(dilan, "Zhiyar Taha",   "0751 888 9900",  2, "09:30", "Pending",   "Child vaccination"),
                V(dilan, "Avin Rashid",   "0770 999 0011",  0, "15:00", "Cancelled", null)
            );

            await db.SaveChangesAsync();
        }

        private static Doctor NewDoctor(string name, string specialty, string email,
                                        string phone, string description)
        {
            var doctor = new Doctor
            {
                FullName = name,
                Specialty = specialty,
                Email = email.ToLowerInvariant(),
                PhoneNumber = phone,
                Description = description,
                ImageUrl = "",
                IsAvailable = true
            };

            doctor.PasswordHash = Hasher.HashPassword(doctor, DemoPassword);
            return doctor;
        }
    }
}
