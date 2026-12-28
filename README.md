# WordClock
Software for a clone of a famous word clock.

The clock itself is made of a picture frame that contains 114 led lights and a Raspberry Pi running [balenaOS](https://www.balena.io/).


In development mode a simulation of the clock is loaded.

## Ambient light (auto brightness)

Set `ambientLight.enabled` to `true` in `config.json` (or `WORDCLOCK_AMBIENT_LIGHT_ENABLED=true`) to measure ambient light and scale LED brightness automatically. Lux is read from the first available Linux IIO illuminance sensor (`/sys/bus/iio/devices/iio:device*/in_illuminance_input`), or from a configured `path` / `command` that outputs a lux number:

```json
{
  "ambientLight": {
    "enabled": true,
    "minLux": 1,
    "maxLux": 500,
    "minBrightness": 0.1,
    "maxBrightness": 1,
    "smoothing": 0.2
  }
}
```

`WORDCLOCK_AMBIENT_LIGHT_FILE` and `WORDCLOCK_AMBIENT_LIGHT_COMMAND` override the sensor source. Without a sensor or when disabled, the configured `brightness` / `dotBrightness` are used unchanged.



## Video
[![Watch the Famous self-made Word Clock in action on YouTube](https://i9.ytimg.com/vi/3srQNBeWttM/mq1.jpg?sqp=CKTRv4kG&rs=AOn4CLAdsGnX8evnOm9JpM7tzOzKEmqzMg)](https://youtu.be/3srQNBeWttM)
