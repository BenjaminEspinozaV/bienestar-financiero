import React from "react";

import Header from "../../components/Header";
import Footer from '../../components/Footer';

import AboutHeader from "../../components/AboutComponents/AboutHeader";
import MissionVision from "../../components/AboutComponents/MissionVision";
import ResearchTeam from "../../components/AboutComponents/ResearchTeam";
import NationalPresence from "../../components/AboutComponents/NationalPresence";
import ContactSection from "../../components/AboutComponents/ContactSection";

import "./About.css";


function AboutPulso() {

    return (

        <>

            <Header />

            <main className="about-page-wrapper">

                <AboutHeader />

                <MissionVision />

                <ResearchTeam />

                <NationalPresence />

                <ContactSection />

            </main>

            <Footer />

        </>

    );

}


export default AboutPulso;