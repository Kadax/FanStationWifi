using FanModelDB;
using FanWorker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System.Net.Http;
using System.Runtime.CompilerServices;

//static void Main()
{
             
        Console.WriteLine("Start...");

}


var db_factory = new FanModelDBContextFactory();

var db =  db_factory.CreateDbContext(null);

await db.Database.MigrateAsync();

Console.WriteLine("Get Config...");

string c = Directory.GetCurrentDirectory();

var builder = new ConfigurationBuilder()
    .SetBasePath(Directory.GetCurrentDirectory()).AddJsonFile("appsettings.json", optional: false);

IConfiguration config = builder.Build();





using var httpClient = new HttpClient
{
    Timeout = TimeSpan.FromSeconds(30)
};

var logger = LoggerFactory.Create(builder => builder.AddConsole()).CreateLogger("Program");

var prometheusClient = new PrometheusClient(httpClient, logger);

try
{
    var sensors_p = await prometheusClient.GetSensorsAsync(
                    config.GetValue<string>("Prometheus:ServerAddress"), 
                    config.GetValue<int>("Prometheus:MaxRetries"),
                    config.GetValue<int>("Prometheus:TimeoutSeconds")
                  );

    var utc = config.GetValue<int>("settings:utc");


    Console.WriteLine($"Found {sensors_p.Count} sensors:");

    foreach (var sensor in sensors_p)
    {
        Console.WriteLine($"  - {sensor}");
    }

    int timeout = 1;

    var types = await db.SensorTypes.ToListAsync();
    
    var esp8266Client = new ESP8266Client(config.GetValue<string>("FanStation:address"), logger);

    var calc = new CalculateSpeed();

    while (true)
    {

        logger.Log(LogLevel.Information, $"Step {DateTime.Now.ToString("dd.MM.yyyy HH:mm:ss")}");

        var date = DateTime.Now;

        var p = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(i => i.IsActive == true);

        logger.Log(LogLevel.Information, $"Profile active: {p.IsActive};");

        if ( p != null)
        {                                       

            var settings = (await db.Settings.AsNoTracking().ToListAsync()).FirstOrDefault(i => i.ProfileId == p.Id);

            var periods = await db.Periods.AsNoTracking().Where(i=>i.ProfileId == p.Id).ToListAsync();

            logger.Log(LogLevel.Information, $"Settings Auto: {settings.isAuto};");

            if (settings != null)
            {
                timeout = settings.PeriodUpdete;

                var sensors = db.Sensors.Where(i => i.IsActive).ToList();

                logger.Log(LogLevel.Information, $"Fetching Fans status");
                var fansStatus = await esp8266Client.GetStatusAsync();

                if (fansStatus != null)
                {
                    logger.Log(LogLevel.Information,
                        $"Fans state - Power: {fansStatus.Power}, Direction: {fansStatus.Direction}, " +
                        $"Speed: {fansStatus.Speed}, ServoPosition: {fansStatus.ServoPosition}");

                    await db.StationStates.AddAsync(new StationState()
                    {
                        Date = DateTime.Now,
                        Direction = fansStatus.Direction,
                        Power = fansStatus.Power,
                        ServoPosition = fansStatus.ServoPosition,
                        Speed = fansStatus.Speed
                    });
                }
                else
                {
                    logger.LogWarning("Could not fetch Fans status");
                }


                foreach (var sensor in sensors)
                {

                    if (types.First(i => i.Id == sensor.TypeId).Source == "Prometheus")
                    {
                        var sensorValue = await prometheusClient.GetSensorValueAsync(config.GetValue<string>("Prometheus:ServerAddress"), sensor.SensorExtID);

                        if (sensorValue != null)
                        {
                            await db.SensorsHistory.AddAsync(new SensorsHistory()
                            {
                                SensorId = sensor.Id,
                                Date = date,
                                Value = (double)sensorValue
                            });

                            await db.SaveChangesAsync();
                        }
                    }
                }

                var sh = await db.SensorsHistory.Where(i => i.Date >= date.AddHours(-1) && i.Sensor.TypeId == 1).ToListAsync();
                var extTemp = await db.SensorsHistory.OrderByDescending(i => i.Date).FirstOrDefaultAsync(i => i.Sensor.TypeId == 2);


                

                var activeperiod = periods.FirstOrDefault(i => i.Start.TimeOfDay < date.AddHours(utc).TimeOfDay && i.End.TimeOfDay >= date.AddHours(utc).TimeOfDay);

                var maxPeriod = 16;

                if (activeperiod != null)
                {
                    maxPeriod = activeperiod.MaxSpeed;
                }


                var speed = calc.Calculate(settings, sh, extTemp.Value, fansStatus, maxPeriod);

                if (settings.isAuto) {

                    if (speed.Speed != fansStatus.Speed)
                    {
                        logger.Log(LogLevel.Information, $"Set speed {speed.Speed}");
                        await esp8266Client.SetSpeedAsync(speed.Speed);
                    }

                    if (speed.ServoPosition != fansStatus.ServoPosition)
                    {
                        logger.Log(LogLevel.Information, $"Set ServoPosition {speed.ServoPosition}");

                        await esp8266Client.SetServoAsync(speed.ServoPosition);
                    }

                    if (speed.Direction != fansStatus.Direction)
                    {
                        logger.Log(LogLevel.Information, $"Set Direction {speed.Direction}");

                        await esp8266Client.SetDirectionAsync(speed.Direction);
                    }

                }
                else
                {
                    logger.Log(LogLevel.Information, $"Regulation disable");
                }

                logger.LogInformation(speed.Speed.ToString());


            }
        }

        Thread.Sleep(timeout *  1000);

    }
}
catch (Exception ex)
{
    Console.WriteLine($"Error: {ex.Message}");
    Console.WriteLine($"Stack trace: {ex.StackTrace}");
}


















