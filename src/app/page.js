"use client";
import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";

const LocationMap = dynamic(
    () => import("@/components/map/locationmap"),
    {
        ssr: false,
        loading: () => <p>Loading map...</p>,
    }
);

const reviews = [
    {
        name: "Ayesha Khan",
        location: "Lahore, Pakistan",
        initials: "AK",
        rating: 5,
        review:
            "The destination ideas made it easier to organize our family trip. Everything felt simple and well organized.",
    },
    {
        name: "Hamza Ali",
        location: "Islamabad, Pakistan",
        initials: "HA",
        rating: 5,
        review:
            "I love the idea of bringing trip planning, destination discovery and budget estimation into one place.",
    },
    {
        name: "Sara Ahmed",
        location: "Multan, Pakistan",
        initials: "SA",
        rating: 4,
        review:
            "A beautiful concept for exploring Pakistan. I would love to use the buddy matching feature for group trips.",
    },
];

export default function Home() {
    const [citySearch, setCitySearch] = useState("");
    const [places, setPlaces] = useState([]);
    const [placesLoading, setPlacesLoading] = useState(false);
    const [placesError, setPlacesError] = useState("");
    const [searchedCity, setSearchedCity] = useState("");
    const [tripDestination, setTripDestination] = useState("");
    const [days, setDays] = useState("");
    const [travelers, setTravelers] = useState("");
    const [tripResult, setTripResult] = useState(null);
    const [currentLocation, setCurrentLocation] = useState(null);
    const [liveLocation, setLiveLocation] = useState(null);
    const [routeResult, setRouteResult] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState("");
    const [chatInput, setChatInput] = useState("");
    const [chatMessages, setChatMessages] = useState([
        {
            from: "assistant",
            text: "Assalam-o-Alaikum! Tell me which place in Pakistan you want to explore. I can help you get started with your travel plan.",
        },
    ]);

    useEffect(() => {
        if (!navigator.geolocation) {
            setRouteError("Your browser does not support location access.");
            return;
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
                console.log("Initial GPS Location:", location);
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
                console.log("Live GPS Location:", location);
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

            const distance = 6371000 * 2 *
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

    async function handlePlaceSearch(event) {
        event.preventDefault();

        const location = citySearch.trim();

        if (!location) {
            setPlacesError("Please enter a city or destination.");
            return;
        }

        setPlacesLoading(true);
        setPlacesError("");
        setPlaces([]);
        setSearchedCity(location);

        try {
            const response = await fetch("/api/places", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ city: location }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to find tourist attractions."
                );
            }

            if (!data.places || data.places.length === 0) {
                setPlacesError("No famous places found. Try another city.");
                return;
            }

            const detailedPlaces = await Promise.all(
                data.places.slice(0, 5).map(async (place) => {
                    const details = await getPlaceDetails(place.id);
                    return { ...details };
                })
            );

            setPlaces(detailedPlaces);
        } catch (error) {
            console.error("Place Search Error:", error);
            setPlacesError(error.message);
        } finally {
            setPlacesLoading(false);
        }
    }

    async function getPlaceDetails(placeId) {
        const response = await fetch(
            `/api/cities?placeId=${encodeURIComponent(placeId)}`
        );
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to fetch place details.");
        }

        return data;
    }
        function handleMapLocationSelect(location) {
        setCurrentLocation(location);
        setRouteResult(null);
        setRouteError("");

        console.log("Selected Starting Location:", location);

        if (tripResult && tripDestination.trim()) {
            handleRouteSearch(tripDestination.trim(), location);
        }
    }

    async function handleRouteSearch(destination, startLocation = currentLocation) {
        console.log("Current Location:", startLocation);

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
                throw new Error(geoData.error || "Destination not found.");
            }

            const routeResponse = await fetch(
                `/api/routing?startLat=${startLocation.lat}&startLon=${startLocation.lon}&endLat=${geoData.lat}&endLon=${geoData.lon}`
            );

            const routeData = await routeResponse.json();

            console.log(
                "ROUTING ERROR DETAILS:",
                JSON.stringify(routeData.details, null, 2)
            );
            console.log("Route Properties:", routeData.features?.[0]?.properties);

            if (!routeResponse.ok) {
                throw new Error(routeData.error || "Unable to calculate route.");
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
                time: Math.round(route.time / 60),
                toll: route.toll,
                destination: geoData.formatted,
                coordinates: feature.geometry.coordinates.flat(),
                directions,
            };

            console.log("TURN BY TURN DIRECTIONS:", directions);
            console.log("FIRST DIRECTION STEP:", route.legs?.[0]?.steps?.[0]);
            console.log("Final Route Result:", result);
            console.log(
                "ACTUAL ROUTE GEOMETRY:",
                JSON.stringify(feature.geometry, null, 2)
            );

            setRouteResult(result);
        } catch (error) {
            setRouteError(error.message);
        } finally {
            setRouteLoading(false);
        }
    }

    async function handleTripSubmit(event) {
        event.preventDefault();

        const numberOfDays = Number(days);
        const numberOfTravelers = Number(travelers);

        if (
            !tripDestination.trim() ||
            numberOfDays < 1 ||
            numberOfTravelers < 1
        ) {
            return;
        }

        const dailyCostPerPerson = 5000;
        const dailyTotal = dailyCostPerPerson * numberOfTravelers;
        const totalBudget = dailyTotal * numberOfDays;
        const perPersonTotal = dailyCostPerPerson * numberOfDays;

        setTripResult({
            destination: tripDestination.trim(),
            days: numberOfDays,
            travelers: numberOfTravelers,
            dailyBudget: dailyTotal,
            totalBudget,
            perPersonBudget: perPersonTotal,
        });

        await handleRouteSearch(tripDestination.trim());
    }

    function handleChatSubmit(event) {
        event.preventDefault();

        const question = chatInput.trim();
        if (!question) return;

        setChatMessages((previous) => [
            ...previous,
            { from: "user", text: question },
            {
                from: "assistant",
                text:
                    "Thanks for your question! This is the Way Finder demo assistant. A real AI response will be connected through an AI API in the next development stage. For now, explore our destination cards and trip budget planner.",
            },
        ]);

        setChatInput("");
    }

    return (
        <main id="home" className="website-shell">
            <div className="main-area">
                <section className="hero-section">
                    <div className="hero-image"></div>
                    <div className="hero-overlay"></div>

                    <div className="hero-content">
                        <div className="eyebrow hero-eyebrow">
                            <span className="eyebrow-line"></span>
                            YOUR JOURNEY STARTS HERE
                        </div>

                        <h1>
                            Discover Pakistan,
                            <br />
                            <span>Your Way.</span>
                        </h1>

                        <p className="hero-description">
                            From breathtaking mountain peaks to peaceful valleys,
                            find the places, people and experiences that make
                            every journey unforgettable.
                        </p>

                        <a href="#trip-planner" className="hero-design-button">
                            Start Designing Your Trip <span>→</span>
                        </a>
                    </div>

                    <div className="hero-side-label">
                        PAKISTAN · A LAND OF DISCOVERY
                    </div>
                </section>

                {/* Smart City Explorer */}
                <section
                    className="section city-explorer-section"
                    id="city-explorer"
                >
                    <div className="section-heading">
                        <div>
                            <div className="eyebrow">
                                <span className="eyebrow-line"></span>
                                DISCOVER THE WORLD
                            </div>

                            <h2>
                                Explore any <span>city or place.</span>
                            </h2>

                            <p className="section-description">
                                Don&apos;t know where to go? Enter any city or destination
                                and discover its famous tourist attractions.
                            </p>
                        </div>
                    </div>

    <form
    className="city-search-form"
    onSubmit={handlePlaceSearch}
>
    <input
        type="text"
        placeholder="Enter any city or place"
        value={citySearch}
        onChange={(event) => setCitySearch(event.target.value)}
    />

    <button
        type="submit"
        disabled={placesLoading}
        className="primary-button"
    >
        {placesLoading ? "Searching..." : "Explore Now →"}
    </button>
</form>

{placesLoading && (
    <div className="places-loading">
        Discovering amazing places for you...
    </div>
)}

                    {placesError && (
                        <div className="places-error">{placesError}</div>
                    )}

                    {places.length > 0 && (
                        <div className="city-results">
                            <div className="city-results-heading">
                                <h3>Famous Places in {searchedCity}</h3>
                                <span>Top {places.length} places</span>
                            </div>

                            <div className="city-places-grid">
                                {places.map((place) => (
                                    <article
                                        className="city-place-card"
                                        key={place.id}
                                    >
                                        <div className="city-place-icon">📍</div>

                                        <div className="city-place-info">
                                            <h3>
                                                {place.displayName?.text ||
                                                    "Tourist Attraction"}
                                            </h3>

                                            <p>
                                                {place.formattedAddress ||
                                                    "Location information unavailable"}
                                            </p>

                                            {place.rating && (
                                                <div className="city-place-rating">
                                                    ⭐ {place.rating}
                                                </div>
                                            )}

                                            <a
                                                href={place.googleMapsUri}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="city-place-link"
                                            >
                                                View on Google Maps ↗
                                            </a>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                <section className="section useful-section" id="nearby">
                    <div className="section-heading">
                        <div>
                            <div className="eyebrow">
                                <span className="eyebrow-line"></span>
                                TRAVEL WITH PEACE OF MIND
                            </div>

                            <h2>
                                Everything you need, <span>nearby.</span>
                            </h2>

                            <p className="section-description">
                                Find useful services to make your journey more comfortable
                                and convenient.
                            </p>
                        </div>
                    </div>

                    <div className="useful-grid">
                        <a href="#trip-planner" className="useful-card">
                            <span className="useful-icon">🏨</span>
                            <div>
                                <h3>Hotels & Stays</h3>
                                <p>Explore accommodation options for your journey.</p>
                            </div>
                            <span className="useful-arrow">↗</span>
                        </a>

                        <a href="#trip-planner" className="useful-card">
                            <span className="useful-icon">🏥</span>
                            <div>
                                <h3>Hospitals</h3>
                                <p>Find medical facilities when you need them.</p>
                            </div>
                            <span className="useful-arrow">↗</span>
                        </a>

                        <a href="#trip-planner" className="useful-card">
                            <span className="useful-icon">🚗</span>
                            <div>
                                <h3>Car Rental</h3>
                                <p>Discover convenient transport options.</p>
                            </div>
                            <span className="useful-arrow">↗</span>
                        </a>

                        <a href="#trip-planner" className="useful-card">
                            <span className="useful-icon">💊</span>
                            <div>
                                <h3>Pharmacies</h3>
                                <p>Locate nearby pharmacies during your trip.</p>
                            </div>
                            <span className="useful-arrow">↗</span>
                        </a>
                    </div>
                </section>
                                <section className="buddy-section" id="travel-buddy">
                    <div className="buddy-illustration">
                        <span className="buddy-sun"></span>
                        <span className="buddy-mountain mountain-back"></span>
                        <span className="buddy-mountain mountain-front"></span>

                        <div className="buddy-people">
                            <span>🧑🏻‍🦱</span>
                            <span>👩🏽‍🦱</span>
                            <span>🧑🏼‍🦰</span>
                        </div>

                        <div className="buddy-note">Better together ✦</div>
                    </div>

                    <div className="buddy-content">
                        <div className="eyebrow">
                            <span className="eyebrow-line"></span>
                            MEET YOUR TRAVEL COMMUNITY
                        </div>

                        <h2>
                            Adventures are
                            <br />
                            better <span>together.</span>
                        </h2>

                        <p>
                            Looking for people who share your destination, dates and
                            interests? Way Finder is designed to help travellers
                            connect and plan journeys together.
                        </p>

                        <div className="buddy-points">
                            <div><span>✓</span> Match by destination and dates</div>
                            <div><span>✓</span> Find travellers with similar interests</div>
                            <div><span>✓</span> Plan group adventures more easily</div>
                        </div>

                        <button
                            className="primary-button"
                            onClick={() =>
                                alert(
                                    "Travel Buddy matching will be available after user accounts and the matching database are implemented."
                                )
                            }
                        >
                            Discover Travel Buddy <span>→</span>
                        </button>
                    </div>
                </section>

                <section className="ai-section" id="ai-assistant">
                    <div className="ai-header">
                        <div className="ai-badge">✧ AI POWERED CONCEPT</div>

                        <h2>
                            Meet your personal
                            <br />
                            <span>travel assistant.</span>
                        </h2>

                        <p>
                            Have a destination in mind? Start a conversation about
                            your next journey.
                        </p>
                    </div>

                    <div className="chat-card">
                        <div className="chat-top">
                            <div className="chat-avatar">✧</div>

                            <div>
                                <strong>Way Finder Assistant</strong>
                                <small><span></span> Demo mode</small>
                            </div>

                            <span className="chat-more">•••</span>
                        </div>

                        <div className="chat-messages" aria-live="polite">
                            {chatMessages.map((message, index) => (
                                <div
                                    key={index}
                                    className={`chat-message ${
                                        message.from === "user" ? "user-message" : ""
                                    }`}
                                >
                                    {message.from === "assistant" && (
                                        <span className="message-avatar">✧</span>
                                    )}

                                    <p>{message.text}</p>
                                </div>
                            ))}
                        </div>

                        <form className="chat-form" onSubmit={handleChatSubmit}>
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(event) => setChatInput(event.target.value)}
                                placeholder="Ask about your next adventure..."
                                aria-label="Ask the travel assistant"
                            />

                            <button type="submit" aria-label="Send message">↑</button>
                        </form>

                        <div className="chat-disclaimer">
                            Demo responses only. Live AI requires an API integration.
                        </div>
                    </div>
                </section>

                <section className="reviews-section" id="reviews">
                    <div className="section">
                        <div className="reviews-header">
                            <div>
                                <div className="eyebrow">
                                    <span className="eyebrow-line"></span>
                                    TRAVEL STORIES
                                </div>

                                <h2>
                                    Every journey has
                                    <br />
                                    a <span>story to tell.</span>
                                </h2>
                            </div>

                            <div className="review-summary">
                                <strong>★★★★★</strong>
                                <span>Sample review showcase</span>
                            </div>
                        </div>

                        <div className="reviews-grid">
                            {reviews.map((review, index) => (
                                <article className="review-card" key={review.name}>
                                    <div className="review-top">
                                        <span className="quote-mark">“</span>

                                        <span className="review-stars">
                                            {"★".repeat(review.rating)}
                                            {"☆".repeat(5 - review.rating)}
                                        </span>
                                    </div>

                                    <p className="review-text">{review.review}</p>

                                    <div className="review-author">
                                        <div className={`review-avatar avatar-${index}`}>
                                            {review.initials}
                                        </div>

                                        <div>
                                            <strong>{review.name}</strong>
                                            <small>{review.location}</small>
                                        </div>

                                        <span className="verified-mark">✦</span>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <p className="review-disclaimer">
                            These are demonstration reviews for the UI. They are not
                            verified customer testimonials.
                        </p>
                    </div>
                </section>

                <section className="final-cta">
                    <div className="cta-decoration">✦</div>
                    <div className="eyebrow cta-eyebrow">THE WORLD IS WAITING</div>

                    <h2>
                        Your next great story
                        <br />
                        starts <span>in Pakistan.</span>
                    </h2>

                    <p>
                        Find your destination. Plan your journey.
                        Make every mile meaningful.
                    </p>

                    <a href="#destinations" className="cta-button">
                        Start exploring <span>↗</span>
                    </a>
                </section>

                <footer className="site-footer">
                    <p>Discover more. Travel smarter. Explore Pakistan.</p>

                    <div className="footer-links">
                        <a href="#services">Services</a>
                        <a href="#destinations">Destinations</a>
                        <a href="#trip-planner">Plan a trip</a>
                    </div>

                    <div className="footer-bottom">
                        <span>© 2026 Way Finder · Academic project prototype</span>
                        <a href="#home">Back to top ↑</a>
                    </div>
                </footer>
            </div>
        </main>
    );
}