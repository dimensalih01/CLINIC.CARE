namespace VisitsApi.Models
{
    public class Visit
    {
        public int Id { get; set; }

        public int? DoctorId { get; set; }

        public Doctor? Doctor { get; set; }

        public string PatientName { get; set; } = "";

        public string PhoneNumber { get; set; } = "";

        public string AppointmentDate { get; set; } = "";

        public string AppointmentTime { get; set; } = "";

        public string? Notes { get; set; }

        public string Status { get; set; } = "Pending";

        public DateTime CreatedAt { get; set; }
    }
}