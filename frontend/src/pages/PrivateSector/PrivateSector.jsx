import React, { useState } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./PrivateSector.css";


const cards = [
  {
    title: "ICE · ÍNDICE DE CONFIANZA EMPRESARIAL",
    value: "58.3",
    unit: "pts",
    color: "cyan",
    change: "+3.2 vs S2 2025"
  },
  {
    title: "PROPENSIÓN A INVERTIR",
    value: "62",
    unit: "%",
    color: "green",
    change: "+5% vs S2 2025"
  },
  {
    title: "EXPECTATIVAS DEL PIB",
    value: "+2.8",
    unit: "%",
    color: "purple",
    change: "+0.4% vs S2 2025"
  },
  {
    title: "EXPECTATIVAS INFLACIÓN",
    value: "4.5",
    unit: "%",
    color: "yellow",
    change: "+0.3% vs S2 2025"
  },
  {
    title: "EXPECTATIVAS TIPO DE CAMBIO",
    value: "7.10",
    unit: "Bs/USD",
    color: "white",
    change: "+0.14 vs S2 2025"
  }
];


const iceData = [
  {name:"S2 2023", value:49},
  {name:"S1 2024", value:51},
  {name:"S2 2024", value:54},
  {name:"S1 2025", value:56},
  {name:"S2 2025", value:57},
  {name:"S1 2026", value:58.3}
];


const investmentData = [
  {name:"Agroindustria", value:71},
  {name:"Manufactura", value:65},
  {name:"Minería", value:48},
  {name:"Servicios", value:60},
  {name:"Textil", value:55}
];


const macroData = [
  {
    name:"PIB",
    actual:68,
    previous:62
  },
  {
    name:"Inflación",
    actual:44,
    previous:51
  },
  {
    name:"TC",
    actual:38,
    previous:45
  },
  {
    name:"Empleo",
    actual:72,
    previous:65
  },
  {
    name:"Demanda",
    actual:70,
    previous:63
  },
  {
    name:"Crédito",
    actual:55,
    previous:50
  }
];


const barriers = [
  {name:"Tipo de cambio",value:78},
  {name:"Burocracia aduanera",value:65},
  {name:"Costos logísticos",value:60},
  {name:"Acceso a crédito",value:48},
  {name:"Regulación exportación",value:43},
  {name:"Infraestructura",value:37}
];


function PrivateSector(){

const [tab,setTab] = useState("ice");


return (

<div className="private-page">


<section className="hero">

<div className="hero-left">

<p className="subtitle">
OBSERVATORIO · SECTOR PRIVADO
</p>

<h1>
Expectativas del Sector
<br/>
Privado Exportador
</h1>


<p className="description">
Termómetro del sentimiento empresarial boliviano:
propensión a invertir, expectativas macroeconómicas
y percepción de barreras al comercio exterior.
</p>

</div>



<div className="info">

<div>
<span>empresas exportadoras</span>
<strong>41</strong>
</div>


<div>
<span>Encuesta semestral</span>
<strong>S1 2026</strong>
</div>


<div>
<span>Cobertura</span>
<strong>Nacional</strong>
</div>

</div>

</section>




<section className="cards">


{
cards.map((card,index)=>(

<div className="card" key={index}>

<h4>{card.title}</h4>


<div className={card.color}>
{card.value}
<span>{card.unit}</span>
</div>


<p>
↗ {card.change}
</p>


</div>


))
}


</section>





<section className="dashboard">


<div className="tabs">

<button
className={tab==="ice"?"active":""}
onClick={()=>setTab("ice")}
>
ICE Histórico
</button>


<button
className={tab==="invest"?"active":""}
onClick={()=>setTab("invest")}
>
Propensión a Invertir
</button>


<button
className={tab==="macro"?"active":""}
onClick={()=>setTab("macro")}
>
Expectativas Macro
</button>


<button
className={tab==="barrier"?"active":""}
onClick={()=>setTab("barrier")}
>
Barreras al Comercio
</button>


</div>



<div className="chart-box">


{
tab==="ice" &&

<>

<h2>
Índice de Confianza Empresarial · Evolución
</h2>

<p>
Evolución semestral del ICE. Escala 0–100 pts.
</p>


<ResponsiveContainer width="100%" height={280}>

<LineChart data={iceData}>

<XAxis dataKey="name"/>

<YAxis/>

<Tooltip
contentStyle={{
background:"#080d20",
border:"1px solid #164e63",
borderRadius:"10px",
color:"#fff"
}}
labelStyle={{
color:"#22d3ee"
}}
/>

<Line
type="monotone"
dataKey="value"
stroke="#20d5ff"
strokeWidth={3}
/>

</LineChart>

</ResponsiveContainer>


<div className="small-boxes">

<div>
S1 2026
<strong>58.3 pts</strong>
</div>

<div>
Variación semestral
<strong>+1.0 pts</strong>
</div>

<div>
Tendencia
<strong>Creciente</strong>
</div>

</div>


</>

}




{
tab==="invest" &&

<>

<h2>
Propensión a Invertir · Por sector
</h2>


<ResponsiveContainer width="100%" height={280}>

<BarChart 
data={barriers} 
layout="vertical"
margin={{
left:40
}}
>

<XAxis type="number"/>

<YAxis dataKey="name" type="category"/>

<Tooltip
contentStyle={{
background:"#080d20",
border:"1px solid #164e63",
borderRadius:"10px",
color:"#fff"
}}
labelStyle={{
color:"#22d3ee"
}}
/>


<Bar
dataKey="value"
fill="#20d5ff"
/>


</BarChart>


</ResponsiveContainer>


</>

}




{
tab==="macro" &&

<ResponsiveContainer width="100%" height={320}>


<RadarChart data={macroData}>

<PolarGrid/>

<PolarAngleAxis dataKey="name"/>


<Radar
dataKey="actual"
stroke="#20d5ff"
fill="#20d5ff"
fillOpacity={0.5}
/>


</RadarChart>


</ResponsiveContainer>

}





{
tab==="barrier" &&

<>

<h2>
Barreras al Comercio Exterior
</h2>


<ResponsiveContainer width="100%" height={320}>

<BarChart 
data={barriers} 
layout="vertical"
margin={{
left:40
}}
>

<XAxis type="number"/>

<YAxis dataKey="name" type="category"/>

<Tooltip
contentStyle={{
background:"#080d20",
border:"1px solid #164e63",
borderRadius:"10px",
color:"#fff"
}}
labelStyle={{
color:"#22d3ee"
}}
/>


<Bar
dataKey="value"
fill="#ff4655"
/>


</BarChart>


</ResponsiveContainer>


</>

}


</div>


</section>




<section className="insights">

<h2>
Insights del sector
</h2>

<p className="insights-description">
Hallazgos clave derivados de la encuesta semestral S1 2026 aplicada a 41 empresas exportadoras bolivianas.
</p>


<div className="insight-grid">


<div>

<h3 className="green-title">
CONFIAZA EN ALZA
</h3>

<p>
El ICE alcanza 58.3 pts en S1 2026, su valor más alto en 3 años, impulsado por el sector agroindustrial.
</p>

</div>


<div>
<h3 className="green-title">
INVERSIÓN POSITIVA
</h3>
<p>
El 62% de empresas presenta una expectativa favorable.
</p>
</div>


<div>
<h3 className="yellow-title">
BARRERA PRINCIPAL
</h3>
<p>
El tipo de cambio es identificado como una preocupación importante.
</p>
</div>



<div>
<h3 className="red-title">
PRESIÓN INFLACIONARIA
</h3>
<p>
Las empresas mantienen expectativas sobre la inflación.
</p>
</div>



<div>
<h3 className="purple-title">
TIPO DE CAMBIO
</h3>
<p>
Las empresas proyectan variaciones en el mercado cambiario.
</p>
</div>



<div>
<h3 className="gray-title">
DEMANDA OPTIMISTA
</h3>
<p>
Existe expectativa favorable sobre la demanda externa.
</p>
</div>


</div>


</section>



</div>


)

}


export default PrivateSector;