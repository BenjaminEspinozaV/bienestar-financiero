import './Home.css';

import Header from '../../components/Header';
import Hero from '../../components/HomeComponents/Hero';
import KpiCards from '../../components/HomeComponents/KpiCards';
import Indicators from '../../components/HomeComponents/Indicators';
import ScientificProduction from '../../components/HomeComponents/ScientificProduction';
import UpcomingEvents from '../../components/HomeComponents/UpcomingEvents';
import FinancialPortals from '../../components/HomeComponents/FinancialPortals';
import Footer from '../../components/Footer';

function Home() {
  return (
    <>
      <Header />

      <main className="container">
        <Hero />
        <KpiCards />
        <Indicators />
        <ScientificProduction />
        <UpcomingEvents />
        <FinancialPortals />
      </main>

      <Footer />
    </>
  );
}

export default Home;