
const typeCards = document.querySelectorAll(".type-card");

const initialInput = document.getElementById("initial");
const monthlyInput = document.getElementById("monthly");
const lumpInput = document.getElementById("lumpsum");
const stepInput = document.getElementById("stepup");
const rateInput = document.getElementById("rate");
const yearsInput = document.getElementById("years");

const initialGroup = document.getElementById("initial-group");
const monthlyGroup = document.getElementById("monthly-group");
const lumpGroup = document.getElementById("lumpsum-group");
const stepGroup = document.getElementById("stepup-group");

const calculateButton = document.getElementById("calculate");

const finalOutput = document.getElementById("final");
const investedOutput = document.getElementById("invested");
const profitOutput = document.getElementById("profit");
const growthOutput = document.getElementById("growth-percent");

const yearTable = document.getElementById("year-table");
const chartCanvas = document.getElementById("growth-chart");

let currentType = "sip";

// Format numbers into Indian currency
function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(value);
}

// Select investment type
typeCards.forEach(card => {
    card.addEventListener("click", () => {

        typeCards.forEach(item => item.classList.remove("active"));
        card.classList.add("active");

        currentType = card.dataset.type;

        // Show and hide the relevant input fields
        initialGroup.classList.remove("hidden");
        monthlyGroup.classList.add("hidden");
        lumpGroup.classList.add("hidden");
        stepGroup.classList.add("hidden");

        if (currentType === "sip") {
            monthlyGroup.classList.remove("hidden");
        }

        else if (currentType === "lumpsum") {
            lumpGroup.classList.remove("hidden");
        }

        else if (currentType === "stepup") {
            monthlyGroup.classList.remove("hidden");
            stepGroup.classList.remove("hidden");
        }

        calculateInvestment();
    });
});

// Calculate investment
function calculateInvestment() {

    let initial = Math.max(0, Number(initialInput.value) || 0);
    let monthly = Math.max(0, Number(monthlyInput.value) || 0);
    let lump = Math.max(0, Number(lumpInput.value) || 0);
    let step = Math.max(0, Number(stepInput.value) || 0) / 100;
    let rate = Math.max(0, Number(rateInput.value) || 0) / 100 / 12;

    let years = Math.floor(Number(yearsInput.value));

    if (!Number.isFinite(years) || years < 1) {
        years = 1;
    }

    years = Math.min(years, 100);

    let balance = initial;
    let totalInvested = initial;
    let currentMonthly = monthly;

    const yearlyData = [];

    // Year 0: initial investment
    yearlyData.push({
        year: 0,
        invested: totalInvested,
        value: balance
    });

    // Calculate month by month
    for (let month = 1; month <= years * 12; month++) {

        // Step-up every 12 months
        if (currentType === "stepup" && month > 1 && (month - 1) % 12 === 0) {
            currentMonthly *= (1 + step);
        }

        // Add monthly investment
        if (currentType === "sip" || currentType === "stepup") {
            balance += currentMonthly;
            totalInvested += currentMonthly;
        }

        // Add lump sum investment
        else if (currentType === "lumpsum" && month === 1) {
            balance += lump;
            totalInvested += lump;
        }

        // Compound monthly
        balance *= (1 + rate);

        // Save yearly results
        if (month % 12 === 0) {
            yearlyData.push({
                year: month / 12,
                invested: totalInvested,
                value: balance
            });
        }
    }

    // Final calculations
    const profit = balance - totalInvested;
    const growth = totalInvested > 0
        ? (profit / totalInvested) * 100
        : 0;

    // Update results
    finalOutput.textContent = formatCurrency(balance);
    investedOutput.textContent = formatCurrency(totalInvested);
    profitOutput.textContent = formatCurrency(profit);
    growthOutput.textContent = growth.toFixed(1) + "%";

    // Update table and chart
    updateTable(yearlyData);
    drawChart(yearlyData);
}

// Create yearly table
function updateTable(data) {

    yearTable.innerHTML = "";

    data.forEach(item => {

        const row = document.createElement("tr");

        const growth = item.value - item.invested;

        row.innerHTML = `
            <td>${item.year === 0 ? "Start" : "Year " + item.year}</td>
            <td>${formatCurrency(item.invested)}</td>
            <td>${formatCurrency(item.value)}</td>
            <td>${formatCurrency(growth)}</td>
        `;

        yearTable.appendChild(row);
    });
}

// Draw investment graph
function drawChart(data) {

    const ctx = chartCanvas.getContext("2d");

    const width = chartCanvas.clientWidth;
    const height = chartCanvas.clientHeight;

    if (!width || !height) return;

    const dpr = window.devicePixelRatio || 1;

    chartCanvas.width = width * dpr;
    chartCanvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const padding = {
        top: 25,
        bottom: 40,
        left: 15,
        right: 15
    };

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const maxValue = Math.max(
        1,
        ...data.map(item => item.value),
        ...data.map(item => item.invested)
    );

    // Draw grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {

        const y = padding.top + (chartHeight / 4) * i;

        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
    }

    // Calculate coordinates
    function getX(index) {
        return padding.left + (index / (data.length - 1 || 1)) * chartWidth;
    }

    function getY(value) {
        return padding.top + chartHeight - (value / maxValue) * chartHeight;
    }

    // Draw portfolio value gradient
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height);

    gradient.addColorStop(0, "rgba(167,139,250,0.30)");
    gradient.addColorStop(1, "rgba(167,139,250,0.01)");

    // Portfolio value area
    ctx.beginPath();

    data.forEach((item, index) => {

        const x = getX(index);
        const y = getY(item.value);

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });

    ctx.lineTo(getX(data.length - 1), height - padding.bottom);
    ctx.lineTo(getX(0), height - padding.bottom);
    ctx.closePath();

    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw invested amount line
    ctx.beginPath();

    data.forEach((item, index) => {

        const x = getX(index);
        const y = getY(item.invested);

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });

    ctx.strokeStyle = "#5d9dff";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Draw portfolio value line
    ctx.beginPath();

    data.forEach((item, index) => {

        const x = getX(index);
        const y = getY(item.value);

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });

    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Draw year labels
    ctx.fillStyle = "#929bb5";
    ctx.font = "12px DM Sans";
    ctx.textAlign = "center";

    data.forEach((item, index) => {

        // Limit the number of labels
        if (
            index === 0 ||
            index === data.length - 1 ||
            item.year % Math.ceil(data.length / 6) === 0
        ) {
            ctx.fillText(
                item.year === 0 ? "Start" : "Y" + item.year,
                getX(index),
                height - 10
            );
        }
    });
}

// Button click
calculateButton.addEventListener("click", calculateInvestment);

// Recalculate when values change
[
    initialInput,
    monthlyInput,
    lumpInput,
    stepInput,
    rateInput,
    yearsInput
].forEach(input => {
    input.addEventListener("input", calculateInvestment);
});

// Redraw chart when window resizes
window.addEventListener("resize", calculateInvestment);

// Initial calculation
calculateInvestment();
