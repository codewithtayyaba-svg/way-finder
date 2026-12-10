"use client";

import { useState } from "react";
import styles from "./travel-buddy.module.css";

export default function TravelBuddy() {
  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
  });

  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  // Handle Input Changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
    setSearched(false);
  };

  // Search Available Travellers
  const handleSubmit = (e) => {
    e.preventDefault();

    if (formData.startDate > formData.endDate) {
      setError("Ending date must be after the starting date.");
      setSearched(false);
      return;
    }

    console.log("Travel Search:", formData);

    setError("");
    setSearched(true);
  };

  return (
    <main className={styles.page}>

      {/* HERO SECTION */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>
            TRAVEL TOGETHER, EXPLORE TOGETHER
          </span>

          <h1>
            Find Your Perfect
            <span> Travel Buddy</span>
          </h1>

          <p>
            Planning a trip? Discover travelers with overlapping travel dates.
            Connect, explore and make your journey memorable.
          </p>

          <a href="#trip-form" className={styles.heroButton}>
            Find Travellers →
          </a>
        </div>
      </section>

      {/* INTRO SECTION */}
      <section className={styles.intro}>
        <span>DISCOVER TRAVEL COMPANIONS</span>

        <h2>Find Travellers for Your Trip</h2>

        <p>
          Enter your travel dates to discover travellers available for the same period.
        </p>
      </section>

      {/* SEARCH FORM */}
      <section className={styles.formSection} id="trip-form">

        <div className={styles.formHeader}>
          <h2>✈️ Search Available Travellers</h2>

          <p>When are you travelling?</p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className={styles.formGrid}>

            {/* STARTING DATE */}
            <div className={styles.inputGroup}>
              <label>Starting Date *</label>

              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>

            {/* ENDING DATE */}
            <div className={styles.inputGroup}>
              <label>Ending Date *</label>

              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                min={formData.startDate || undefined}
                required
              />
            </div>

          </div>

          {error && (
            <p className={styles.errorMessage}>
              {error}
            </p>
          )}

          <button
            type="submit"
            className={styles.submitButton}
          >
            Search Travellers →
          </button>

        </form>
      </section>

      {/* SEARCH RESULTS */}
      {searched && (
        <section className={styles.resultsSection}>

          <h2>Available Travellers</h2>

          <p>
            Starting Date: {formData.startDate}
          </p>

          <p>
            Ending Date: {formData.endDate}
          </p>

          <div className={styles.noResults}>
            <h3>Finding Your Travel Companions!</h3>

            <p>
              Your search has been submitted successfully.
              Traveller matching will display results once
              the database is connected.
            </p>
          </div>

        </section>
      )}

    </main>
  );
}