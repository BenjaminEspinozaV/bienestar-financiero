const db = require("../config/db");

async function getICAQuestions() {
  const [rows] = await db.query(`
    SELECT
      id,
      question,
      answers,
      dimension
    FROM icaquestions
    ORDER BY id
  `);

  return rows;
}

module.exports = {
  getICAQuestions,
};