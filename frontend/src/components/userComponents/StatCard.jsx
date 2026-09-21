function StatCard({
    title,
    value,
    variant = ""
}) {

    return (

        <div
            className={`stat-card ${variant}`}
        >

            <span className="stat-card-title">
                {title}
            </span>

            <span className="stat-card-value">
                {value}
            </span>

        </div>
    );
}


export default StatCard;