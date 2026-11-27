using FanStationWifi.WebApi.DTOs;

namespace FanStationWifi.WebApi.Services;

public interface IStationStateService
{
    Task<StationStateDTO?> GetLatestStationStateAsync();
}