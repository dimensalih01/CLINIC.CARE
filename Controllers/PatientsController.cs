using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VisitsApi.Data;
using VisitsApi.Models;
using VisitsApi.Services;

namespace VisitsApi.Controllers
{
    [ApiController]
    [Authorize(Policy = AdminAccess.Policy)]
    [Route("api/[controller]")]
    public class PatientsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PatientsController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/patients
        [HttpGet]
        public async Task<IActionResult> GetPatients()
        {
            var patients = await _context.Patients.ToListAsync();
            return Ok(patients);
        }

        // GET: api/patients/1
        [HttpGet("{id}")]
        public async Task<IActionResult> GetPatient(int id)
        {
            var patient = await _context.Patients.FindAsync(id);

            if (patient == null)
                return NotFound(new { message = "Patient not found" });

            return Ok(patient);
        }

        // POST: api/patients
        [HttpPost]
        public async Task<IActionResult> CreatePatient(Patient patient)
        {
            patient.Id = 0;
            patient.CreatedAt = DateTime.UtcNow;

            _context.Patients.Add(patient);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetPatient),
                new { id = patient.Id },
                patient
            );
        }

        // PUT: api/patients/1
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePatient(
            int id, Patient updatedPatient)
        {
            var patient = await _context.Patients.FindAsync(id);

            if (patient == null)
                return NotFound(new { message = "Patient not found" });

            patient.FullName = updatedPatient.FullName;
            patient.Email = updatedPatient.Email;
            patient.PhoneNumber = updatedPatient.PhoneNumber;
            patient.Gender = updatedPatient.Gender;
            patient.DateOfBirth = updatedPatient.DateOfBirth;
            patient.Address = updatedPatient.Address;

            await _context.SaveChangesAsync();

            return Ok(patient);
        }

        // DELETE: api/patients/1
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePatient(int id)
        {
            var patient = await _context.Patients.FindAsync(id);

            if (patient == null)
                return NotFound(new { message = "Patient not found" });

            _context.Patients.Remove(patient);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Patient deleted successfully" });
        }
    }
}