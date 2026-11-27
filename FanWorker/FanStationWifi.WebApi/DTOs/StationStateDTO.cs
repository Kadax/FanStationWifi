namespace FanStationWifi.WebApi.DTOs;

public class StationStateDTO
{
    public int Id { get; set; }
    public int Power { get; set; }
    public int Direction { get; set; }
    public int Speed { get; set; }
    public int ServoPosition { get; set; }
    public DateTime Date { get; set; }
}