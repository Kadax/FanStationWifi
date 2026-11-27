using FanStationWifi.WebApi.DTOs;
using FanStationWifi.WebApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace FanStationWifi.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[ProducesResponseType(401)]
[ProducesResponseType(403)]
[ProducesResponseType(404)]
public class StationStatesController : ControllerBase
{
    private readonly IStationStateService _stationStateService;

    public StationStatesController(IStationStateService stationStateService)
    {
        _stationStateService = stationStateService;
    }

    [HttpGet("latest")]
    [ProducesResponseType(typeof(StationStateDTO), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<StationStateDTO>> GetLatestStationState()
    {
        var state = await _stationStateService.GetLatestStationStateAsync();
        return state == null ? NotFound() : Ok(state);
    }
}