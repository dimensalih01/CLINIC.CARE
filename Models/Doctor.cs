namespace VisitsApi.Models
{
    public class Doctor
    {
        public int Id { get; set; }

        public string FullName { get; set; } = "";

        public string Email { get; set; } = "";

        public string PasswordHash { get; set; } = "";

        public string PhoneNumber { get; set; } = "";

        public string Specialty { get; set; } = "";

        public string Description { get; set; } = "";

        public string ImageUrl { get; set; } = "";

        public bool IsAvailable { get; set; } = true;
    }
}