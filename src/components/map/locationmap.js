"use client";

import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Polyline,
    useMapEvents,
    useMap,
} from "react-leaflet";

import { useEffect } from "react";

function MapClickHandler({ onLocationSelect }) {
    useMapEvents({
        click(event) {
            onLocationSelect({
                lat: event.latlng.lat,
                lon: event.latlng.lng,
            });
        },
    });

    return null;
}

function MapUpdater({ currentLocation, routeCoordinates }) {
    const map = useMap();

    useEffect(() => {
        if (routeCoordinates && routeCoordinates.length > 0) {
            const bounds = routeCoordinates.map(([lon, lat]) => [
                lat,
                lon,
            ]);

            map.fitBounds(bounds, { padding: [40, 40] });
        } else if (currentLocation) {
            map.setView(
                [currentLocation.lat, currentLocation.lon],
                13
            );
        }
    }, [currentLocation, routeCoordinates, map]);

    return null;
}

export default function LocationMap({
    currentLocation,
    routeResult,
    onLocationSelect,
}) {
    const defaultCenter = [30.3753, 69.3451];

  const routeCoordinates = routeResult?.coordinates || [];

const routeLine = routeCoordinates
    .filter(
        (point) =>
            Array.isArray(point) &&
            point.length >= 2 &&
            Number.isFinite(Number(point[0])) &&
            Number.isFinite(Number(point[1]))
    )
    .map(([lon, lat]) => [
        Number(lat),
        Number(lon),
    ]);

const destination =
    routeLine.length > 0
        ? routeLine[routeLine.length - 1]
        : null;

    return (
        <div
            style={{
                width: "100%",
                height: "400px",
                borderRadius: "12px",
                overflow: "hidden",
            }}
        >
            <MapContainer
                center={
                    currentLocation
                        ? [currentLocation.lat, currentLocation.lon]
                        : defaultCenter
                }
                zoom={currentLocation ? 13 : 5}
                style={{ width: "100%", height: "100%" }}
            >
   <TileLayer
    attribution='© <a href="https://www.maptiler.com/">MapTiler</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${process.env.NEXT_PUBLIC_MAPTILER_KEY}`}
    maxZoom={20}
/>

                <MapClickHandler
                    onLocationSelect={onLocationSelect}
                />

                <MapUpdater
                    currentLocation={currentLocation}
                    routeCoordinates={routeCoordinates}
                />

                {currentLocation && (
                    <CircleMarker
                        center={[
                            currentLocation.lat,
                            currentLocation.lon,
                        ]}
                        radius={9}
                        pathOptions={{
                            color: "green",
                            fillColor: "green",
                            fillOpacity: 0.9,
                        }}
                    />
                )}

                {routeLine.length > 0 && (
                    <Polyline
                        positions={routeLine}
                        pathOptions={{
                            color: "#1677ff",
                            weight: 5,
                            opacity: 0.85,
                        }}
                    />
                )}

                {destination && (
                    <CircleMarker
                        center={destination}
                        radius={9}
                        pathOptions={{
                            color: "red",
                            fillColor: "red",
                            fillOpacity: 0.9,
                        }}
                    />
                )}
            </MapContainer>
        </div>
    );
}