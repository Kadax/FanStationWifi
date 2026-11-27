using AutoMapper;
using FanStationWifi.WebApi.DTOs;

namespace FanStationWifi.WebApi.Profiles;

public class StationStateProfile : AutoMapper.Profile
{
    public StationStateProfile()
    {
        CreateMap<FanModelDB.StationState, StationStateDTO>();
    }
}