namespace IceRelay.Api.Helpers;

public static class Geo
{
    public static double DistanceKm(double lat1, double lon1, double lat2, double lon2)
    {
        const double earthRadiusKm = 6371;
        var latitudeDelta = double.DegreesToRadians(lat2 - lat1);
        var longitudeDelta = double.DegreesToRadians(lon2 - lon1);
        var a = Math.Pow(Math.Sin(latitudeDelta / 2), 2) +
                Math.Cos(double.DegreesToRadians(lat1)) * Math.Cos(double.DegreesToRadians(lat2)) *
                Math.Pow(Math.Sin(longitudeDelta / 2), 2);
        return earthRadiusKm * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(Math.Max(0, 1 - a)));
    }

    public static bool IsValid(double latitude, double longitude) =>
        double.IsFinite(latitude) && double.IsFinite(longitude) &&
        latitude is >= -90 and <= 90 && longitude is >= -180 and <= 180;
}

public readonly record struct GeoBounds(double North, double South, double East, double West)
{
    public bool IsValid =>
        Geo.IsValid(North, East) && Geo.IsValid(South, West) && South <= North;
}