using System;
using System.Collections.Generic;
using System.Text;
using System.Text.Json.Serialization;

namespace FanModelDB
{
    public class StationState
    {
        public int Id { get; set; }
        public int Power { get; set; }
        public int Direction { get; set; }
        public int Speed { get; set; }
        public int ServoPosition { get; set; }
        public DateTime Date { set; get; } = DateTime.Now;
    }
}
