using AutoMapper;
using FanModelDB;
using FanStationWifi.WebApi.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FanStationWifi.WebApi.Services;

public class StationStateService : IStationStateService
{
    private readonly FanModelDBContext _context;
    private readonly IMapper _mapper;

    public StationStateService(FanModelDBContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<StationStateDTO?> GetLatestStationStateAsync()
    {
        var state = await _context.StationStates
            .OrderByDescending(s => s.Date)
            .ThenByDescending(s => s.Id)
            .FirstOrDefaultAsync();

        return state == null ? null : _mapper.Map<StationStateDTO>(state);
    }
}