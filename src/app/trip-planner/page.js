"use client";

import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import "./trip-planner.css";
const LocationMap = dynamic(
    () => import("@/components/map/locationmap"),
    {
        ssr: false,
        loading: () => <p>Loading map...</p>,
    }
);

export default function TripPlannerPage() {
    const [tripDestination, setTripDestination] = useState("");
    const [days, setDays] = useState("");
    const [travelers, setTravelers] = useState("");
    const [tripResult, setTripResult] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const [currentLocation, setCurrentLocation] = useState(null);
    const [liveLocation, setLiveLocation] = useState(null);

    const [routeResult, setRouteResult] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState("");

    // Get current GPS location
    useEffect(() => {
        if (!navigator.geolocation) {
            const timeoutId = window.setTimeout(() => {
                setRouteError("Your browser does not support location access.");
            }, 0);

            return () => window.clearTimeout(timeoutId);
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 1000,
        };

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const location = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                };

                setCurrentLocation((previous) => previous ?? location);
                setLiveLocation(location);
            },
            (error) => {
                console.log("GPS Error:", error.message);
                setRouteError("Please allow location access.");
            },
            options
        );

        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                const location = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                };

                setLiveLocation(location);
            },
            (error) => {
                console.log("Live GPS Error:", error.message);
            },
            options
        );

        return () => {
            navigator.geolocation.clearWatch(watchId);
        };
    }, []);

    // Find current navigation direction
    const currentDirectionIndex = useMemo(() => {
        if (!liveLocation || !routeResult?.coordinates?.length) {
            return 0;
        }

        const coordinates = routeResult.coordinates;
        let nearestIndex = 0;
        let minimumDistance = Infinity;

        coordinates.forEach((point, index) => {
            const [lon, lat] = point;

            const dLat = (lat - liveLocation.lat) * Math.PI / 180;
            const dLon = (lon - liveLocation.lon) * Math.PI / 180;

            const a =
                Math.sin(dLat / 2) ** 2 +
                Math.cos(liveLocation.lat * Math.PI / 180) *
                Math.cos(lat * Math.PI / 180) *
                Math.sin(dLon / 2) ** 2;

            const distance =
                6371000 *
                2 *
                Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

            if (distance < minimumDistance) {
                minimumDistance = distance;
                nearestIndex = index;
            }
        });

        if (minimumDistance > 100) {
            return 0;
        }

        const nextIndex = routeResult.directions.findIndex(
            (direction) => nearestIndex < direction.toIndex
        );

        return nextIndex === -1
            ? routeResult.directions.length - 1
            : nextIndex;
    }, [liveLocation, routeResult]);

    // Calculate route
    async function handleRouteSearch(
        destination,
        startLocation = currentLocation
    ) {
        if (!startLocation) {
            setRouteError("Please allow location access first.");
            return;
        }

        setRouteLoading(true);
        setRouteError("");
        setRouteResult(null);

        try {
            const geoResponse = await fetch(
                `/api/geocode?city=${encodeURIComponent(destination)}`
            );

            const geoData = await geoResponse.json();

            if (!geoResponse.ok) {
                throw new Error(
                    geoData.error || "Destination not found."
                );
            }

            const routeResponse = await fetch(
                `/api/routing?startLat=${startLocation.lat}&startLon=${startLocation.lon}&endLat=${geoData.lat}&endLon=${geoData.lon}`
            );

            const routeData = await routeResponse.json();

            if (!routeResponse.ok) {
                throw new Error(
                    routeData.error || "Unable to calculate route."
                );
            }

            const feature = routeData.features[0];
            const route = feature.properties;

            const directions = (route.legs || []).flatMap((leg) =>
                (leg.steps || []).map((step) => ({
                    instruction:
                        step.instruction?.transition_instruction ||
                        step.instruction?.text ||
                        "Continue on the road",
                    text: step.instruction?.text || "",
                    postTransitionInstruction:
                        step.instruction?.post_transition_instruction || "",
                    type: step.instruction?.type || "",
                    fromIndex: step.from_index,
                    toIndex: step.to_index,
                    distance: step.distance,
                    time: step.time,
                }))
            );

            const result = {
                distance: (route.distance / 1000).toFixed(1),
                destinationLat: geoData.lat,
                destinationLon: geoData.lon,
                time: Math.round(route.time / 60),
                toll: route.toll,
                destination: geoData.formatted,
                coordinates: feature.geometry.coordinates.flat(),
                directions,
            };

            setRouteResult(result);
            return result;
        } catch (error) {
            setRouteError(error.message);
            return null;
        } finally {
            setRouteLoading(false);
        }
    }
    // Fetch destination places using Geoapify
    async function fetchDestinationPlaces(lat, lon) {
        const categories = [
            "accommodation",
            "catering.restaurant",
            "tourism",
            "parking",
        ].join(",");

        const response = await fetch(
            `/api/geoapify?lat=${lat}&lon=${lon}&category=${encodeURIComponent(categories)}&radius=5000`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to fetch destination places."
            );
        }

        return data.features || [];
    }
    // Select starting location from map
    function handleMapLocationSelect(location) {
        setCurrentLocation(location);
        setRouteResult(null);
        setRouteError("");

        if (tripResult && tripDestination.trim()) {
            handleRouteSearch(tripDestination.trim(), location);
        }
    }

    // Submit trip budget form
    async function handleTripSubmit(event) {
        event.preventDefault();

        const numberOfDays = Number(days);
        const numberOfTravelers = Number(travelers);

        if (
            !tripDestination.trim() ||
            numberOfDays < 1 ||
            numberOfTravelers < 1
        ) {
            alert("Please enter valid trip details.");
            return;
        }

        try {
            setIsGenerating(true);
            setTripResult(null);

            // Step 1: Calculate route
            const calculatedRoute = await handleRouteSearch(
                tripDestination.trim()
            );

            if (!calculatedRoute) {
                alert("Unable to calculate route. Please check your location.");
                return;
            }

            // Step 2: Get nearby destination places
            const destinationPlaces = await fetchDestinationPlaces(
                calculatedRoute.destinationLat,
                calculatedRoute.destinationLon
            );

            // Send only useful place information to AI
            const nearbyPlaces = destinationPlaces.slice(0, 20).map((place) => ({
                name: place.properties?.name || "Unknown place",
                address: place.properties?.formatted || "",
                categories: place.properties?.categories || [],
            }));

            // Step 3: Get latest petrol price
            const fuelResponse = await fetch("/api/fuel");
            const fuelData = await fuelResponse.json();

            if (!fuelResponse.ok || !fuelData.success) {
                throw new Error("Unable to fetch latest petrol price.");
            }

            const petrolProduct = fuelData.fuelPrices.products.find(
                (item) => item.product === "Motor Spirit (Petrol)"
            );

            if (!petrolProduct) {
                throw new Error("Petrol price is not available.");
            }

            // Step 4: Calculate transport cost
            const petrolPrice = petrolProduct.pricePkr;
            const carAverage = 12;

            const distance = Number(calculatedRoute.distance);
            const roundTripDistance = distance * 2;

            const transportCost = Math.ceil(
                (roundTripDistance / carAverage) * petrolPrice
            );

            // Step 5: Send trip details to Gemini AI
            const aiResponse = await fetch("/api/ai-trip", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    destination: tripDestination.trim(),
                    days: numberOfDays,
                    travelers: numberOfTravelers,
                    transportCost,
                    nearbyPlaces,
                }),
            });

            const aiData = await aiResponse.json();

            if (!aiResponse.ok || !aiData.success) {
                throw new Error(
                    aiData.error || "AI could not generate your trip plan."
                );
            }

            const plan = aiData.plan;
            console.log("GEMINI AI PLAN:", plan);
            const budget = plan.budget;

            // Step 6: Get budget categories from AI
            const hotelCost = Number(budget.hotelCost) || 0;
            const foodCost = Number(budget.foodCost) || 0;
            const activitiesCost = Number(budget.activitiesCost) || 0;
            const otherCost = Number(budget.otherCost) || 0;

            // Use actual calculated transport cost
            const totalBudget =
                hotelCost +
                foodCost +
                transportCost +
                activitiesCost +
                otherCost;

            const dailyBudget = Math.ceil(totalBudget / numberOfDays);

            const perPersonBudget = Math.ceil(
                totalBudget / numberOfTravelers
            );

            // Step 7: Save complete trip result
            setTripResult({
                destination: tripDestination.trim(),
                days: numberOfDays,
                travelers: numberOfTravelers,
                distance,
                transportCost,
                hotelCost,
                foodCost,
                activitiesCost,
                otherCost,
                totalBudget,
                dailyBudget,
                perPersonBudget,
                itinerary: plan.itinerary || [],
                disclaimer:
                    plan.disclaimer || "All prices are approximate estimates.",
            });
        } catch (error) {
            console.error("Trip Planner Error:", error);
            alert(error.message || "Unable to generate your trip plan.");
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <main className="website-shell">
            <div className="main-area">
                <section className="planning-section" id="trip-planner">
                    <div className="planning-image">
                        <Image
                            src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=85"
                            alt="Scenic mountain lake for a travel adventure"
                            fill
                            sizes="(max-width: 900px) 100vw, 45vw"
                            loading="lazy"
                            unoptimized
                        />

                        <div className="planning-image-caption">
                            <span>✦</span>
                            <div>
                                <strong>Your journey, your rules.</strong>
                                <small>Make every moment count.</small>
                            </div>
                        </div>
                    </div>

                    <div className="planning-content">
                        <div className="eyebrow">
                            <span className="eyebrow-line"></span>
                            PLAN WITH CONFIDENCE
                        </div>

                        <h2>
                            Make every moment
                            <br />
                            <span>count.</span>
                        </h2>

                        <p>
                            Create your travel budget and estimate how much
                            you can spend per day and per traveller.
                        </p>

                        <form
                            className="trip-form"
                            onSubmit={handleTripSubmit}
                        >
                            <label>
                                Destination
                                <input
                                    type="text"
                                    placeholder="Enter your destination (e.g. Hunza, Skardu)"
                                    value={tripDestination}
                                    onChange={(event) =>
                                        setTripDestination(event.target.value)
                                    }
                                    required
                                />
                            </label>

                            <div className="trip-form-row">
                                <label>
                                    Trip Duration (Days)
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Enter days"
                                        value={days}
                                        onChange={(event) =>
                                            setDays(event.target.value)
                                        }
                                        required
                                    />
                                </label>

                                <label>
                                    Travellers
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Number of travellers"
                                        value={travelers}
                                        onChange={(event) =>
                                            setTravelers(event.target.value)
                                        }
                                        required
                                    />
                                </label>
                            </div>

                            <button
                                type="submit"
                                className="primary-button trip-submit"
                                disabled={isGenerating}
                            >
                                {isGenerating ? (
                                    <>🌍 Planning Your Trip...</>
                                ) : (
                                    <>Estimate My Trip Budget →</>
                                )}
                            </button>
                        </form>
                    </div>
                </section>

                {tripResult && (
                    <section className="trip-results-panel">
                        <div className="trip-results-heading">
                            <span>✓</span>
                            <div>
                                <h2>
                                    Your Trip Plan for {tripResult.destination}
                                </h2>
                                <p>
                                    {tripResult.days} Days · {tripResult.travelers}{" "}
                                    Travellers
                                </p>
                            </div>
                        </div>

                        {tripResult.itinerary?.length > 0 && (
                            <div className="ai-itinerary">
                                <h3>🗓️ Your Travel Itinerary</h3>

                                <div className="ai-itinerary-days">
                                    {tripResult.itinerary.map((day, index) => (
                                        <div
                                            className="itinerary-day"
                                            key={index}
                                        >
                                            <h4>Day {day.day}</h4>
                                            <h5>{day.title}</h5>

                                            {day.places?.map(
                                                (place, placeIndex) => (
                                                    <div
                                                        className="itinerary-place"
                                                        key={placeIndex}
                                                    >
                                                        <strong>
                                                            📍 {place.name}
                                                        </strong>
                                                        <p>{place.description}</p>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="budget-breakdown">
                            <h3>💰 Estimated Budget Breakdown</h3>

                            <div className="budget-items">
                                <p>
                                    <strong>🚗 Transport Cost:</strong> PKR{" "}
                                    {tripResult.transportCost.toLocaleString(
                                        "en-PK"
                                    )}
                                </p>
                                <p>
                                    <strong>🏨 Hotel / Accommodation:</strong> PKR{" "}
                                    {tripResult.hotelCost.toLocaleString(
                                        "en-PK"
                                    )}
                                </p>
                                <p>
                                    <strong>🍽️ Food Expenses:</strong> PKR{" "}
                                    {tripResult.foodCost.toLocaleString("en-PK")}
                                </p>
                                <p>
                                    <strong>🎫 Activities & Sightseeing:</strong>{" "}
                                    PKR{" "}
                                    {tripResult.activitiesCost.toLocaleString(
                                        "en-PK"
                                    )}
                                </p>
                                <p>
                                    <strong>🛣️ Other Expenses:</strong> PKR{" "}
                                    {tripResult.otherCost.toLocaleString(
                                        "en-PK"
                                    )}
                                </p>
                            </div>

                            <div className="budget-total">
                                <p>
                                    Daily Estimated Budget: PKR{" "}
                                    {tripResult.dailyBudget.toLocaleString(
                                        "en-PK"
                                    )}
                                </p>
                                <h3>
                                    Total Trip Budget: PKR{" "}
                                    {tripResult.totalBudget.toLocaleString(
                                        "en-PK"
                                    )}
                                </h3>
                                <h4>
                                    Budget Per Person: PKR{" "}
                                    {tripResult.perPersonBudget.toLocaleString(
                                        "en-PK"
                                    )}
                                </h4>
                                <p>
                                    🧭 Route Distance: {tripResult.distance} km
                                    (one way)
                                </p>
                            </div>

                            <small>{tripResult.disclaimer}</small>
                        </div>
                    </section>
                )}

                {tripResult && (
                    <>
                        {/* Route Summary */}
                        {routeResult && (
                            <div className="budget-result route-summary-card">
                                <h3>🧭 Your Route Summary</h3>
                                <strong>
                                    Route to {routeResult.destination}
                                </strong>

                                <div className="route-summary-details">
                                    <div>
                                        <span>Distance</span>
                                        <strong>
                                            {routeResult.distance} km
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Travel Time</span>
                                        <strong>
                                            {Math.floor(routeResult.time / 60)}h{" "}
                                            {routeResult.time % 60}m
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Toll Road</span>
                                        <strong>
                                            {routeResult.toll ? "Yes" : "No"}
                                        </strong>
                                    </div>
                                </div>

                                <small>Route calculated using Geoapify.</small>
                            </div>
                        )}

                        {/* Starting Location and Map */}
                        <div className="trip-map-wrapper">
                            <h3>Select Your Starting Location</h3>

                            <p>
                                Your GPS location is selected automatically. If
                                it is inaccurate, click the map to correct your
                                starting point.
                            </p>

                            {currentLocation && (
                                <p>
                                    Selected Coordinates:{" "}
                                    {currentLocation.lat.toFixed(6)},{" "}
                                    {currentLocation.lon.toFixed(6)}
                                </p>
                            )}

                            {!currentLocation && (
                                <p>
                                    GPS location is unavailable. Click the map
                                    to select your starting point.
                                </p>
                            )}

                            <div className="navigation-map-container">
                                {routeResult?.directions?.length > 0 &&
                                    currentDirectionIndex >= 0 && (
                                        <div className="navigation-banner">
                                            <div className="navigation-icon">
                                                ↑
                                            </div>
                                            <div className="navigation-text">
                                                <strong>
                                                    {
                                                        routeResult.directions[
                                                            currentDirectionIndex
                                                        ]?.instruction
                                                    }
                                                </strong>
                                                <p>
                                                    {Math.round(
                                                        routeResult.directions[
                                                            currentDirectionIndex
                                                        ]?.distance || 0
                                                    )}{" "}
                                                    m
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                <LocationMap
                                    currentLocation={currentLocation}
                                    routeResult={routeResult}
                                    onLocationSelect={handleMapLocationSelect}
                                />
                            </div>

                            {routeLoading && (
                                <div className="budget-result">
                                    Calculating your route...
                                </div>
                            )}

                            {routeError && (
                                <div className="places-error">
                                    {routeError}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}