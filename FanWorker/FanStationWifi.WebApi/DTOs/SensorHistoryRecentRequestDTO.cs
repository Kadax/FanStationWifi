using System.ComponentModel.DataAnnotations;

namespace FanStationWifi.WebApi.DTOs;

public class SensorHistoryRecentRequestDTO
{
    [Required(ErrorMessage = "Minutes parameter is required")]
    public string Minutes { get; set; } = string.Empty;

    public bool IsValid(TimeSpan parsedTimeSpan)
    {
        return parsedTimeSpan.TotalMinutes >= 1 && parsedTimeSpan.TotalMinutes <= 720;
    }
}