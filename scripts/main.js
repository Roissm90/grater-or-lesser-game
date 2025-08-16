// ========================
// CONFIGURACIÓN
// ========================
const SUITS = ["hearts", "spades", "clubs", "diamonds"];
const SUIT_SYMBOL = { hearts: "♥", spades: "♠", clubs: "♣", diamonds: "♦" };
const RANKS = [
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
  { label: "6", value: 6 },
  { label: "7", value: 7 },
  { label: "8", value: 8 },
  { label: "9", value: 9 },
  { label: "10", value: 10 },
  { label: "J", value: 11 },
  { label: "Q", value: 12 },
  { label: "K", value: 13 },
  { label: "A", value: 14 },
];

// Estado
let playerSuit = null;
let deck = []; 
let currentCard = null;
let nextCard = null;
let score = 0;
let streak = 0;
let lives = 3;
let roundActive = false;
let lockGuess = false; 
let historyIds = [];

// ========================
// UTILIDADES
// ========================
function deckForSuit(suit) {
  return RANKS.map((r) => ({
    rank: r.label,
    value: r.value,
    suit,
    id: `${suit}-${r.label}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function updateHUD() {
  $("#score").text(score);
  $("#streak").text(streak);
  $("#lives").text(lives);
  $("#cards-left").text(deck.length + (nextCard ? 1 : 0));
}

// ========================
// RENDER
// ========================
function cardHTML(card, flipped = false) {
  return $(`
    <div class="card ${card.suit}${flipped ? " flipped" : ""}" data-id="${card.id}">
      <div class="card-inner">
        <div class="face back"></div>
        <div class="face front">
          <div class="content">
            <div class="rank">${card.rank}</div>
            <div class="suit top-left">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit top-right">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit bottom-left">${SUIT_SYMBOL[card.suit]}</div>
            <div class="suit bottom-right">${SUIT_SYMBOL[card.suit]}</div>
          </div>
        </div>
      </div>
    </div>
  `);
}

function showCurrent(card, delayFlip = 500) {
  const $wrap = $("#current-card").empty();
  const $c = cardHTML(card, false);
  $wrap.append($c);
  setTimeout(() => $c.addClass("flipped"), delayFlip);
}

function showNextBack() {
  const $wrap = $("#next-card").empty();
  if (nextCard) $wrap.append(cardHTML(nextCard, false));
}

function addToHistory(card) {
  if (!card || historyIds.includes(card.id)) return;
  historyIds.push(card.id);
  $("#history").append(cardHTML(card, true)); 
}

function renderRemaining() {
  $("#remaining").empty();
  const remaining = [...deck];
  if (nextCard) remaining.unshift(nextCard); // incluir la carta que está por jugar
  remaining.forEach((card) => {
    $("#remaining").append(cardHTML(card, true));
  });
}

function revealNextThenScore(guessHigher) {
  if (!nextCard) return;
  lockGuess = true;

  const $next = $("#next-card .card");
  setTimeout(() => $next.addClass("flipped"), 30);

  setTimeout(() => {
    const result = compare(currentCard, nextCard, guessHigher);
    applyResult(result);

    //addToHistory(nextCard);

    currentCard = nextCard;

    if (deck.length > 0) {
      nextCard = deck.shift();
      showCurrent(currentCard, 0);
      showNextBack();
      $("#result").text("");
      lockGuess = false;
      updateHUD();
      renderRemaining();
    } else {
      nextCard = null;
      updateHUD();
      renderRemaining();
      endRound();
      $('.remaining-box h3').text('');
    }
  }, 520);
}

function compare(curr, next, guessHigher) {
  if (guessHigher) {
    if (next.value > curr.value) return "correct";
    if (next.value < curr.value) return "wrong";
  } else {
    if (next.value < curr.value) return "correct";
    if (next.value > curr.value) return "wrong";
  }
  return "tie";
}

function applyResult(r) {
  if (r === "correct") {
    streak += 1;
    score += 100 + (streak - 1) * 25;
    $("#result").text("¡Acertaste!");
  } else if (r === "wrong") {
    streak = 0;
    lives -= 1;
    $("#result").text("Fallaste");
  } else {
    $("#result").text("Empate");
  }
  updateHUD();
  if (lives <= 0) endRound();
}

// ========================
// FLUJO DE PARTIDA
// ========================
function startRound() {
  score = 0;
  streak = 0;
  lives = 3;
  roundActive = true;
  lockGuess = false;

  historyIds = [];
  $("#history").empty();

  deck = shuffle(deckForSuit(playerSuit));
  currentCard = deck.shift();
  nextCard = deck.shift();

  updateHUD();
  showCurrent(currentCard, 500);
  showNextBack();

  //setTimeout(() => addToHistory(currentCard), 520);

  renderRemaining();

  $("#btn-higher, #btn-lower").prop("disabled", false);
  $("#btn-new-round").prop("disabled", true);
  $("#btn-change-suit").prop("disabled", true);
  $('.remaining-box h3').text('Remaining cards');
}

function endRound() {
  roundActive = false;
  $("#btn-higher, #btn-lower").prop("disabled", true);
  $("#btn-new-round").prop("disabled", false);
  $("#btn-change-suit").prop("disabled", false);

  if (lives <= 0) {
    $("#result").text("Fin: sin vidas");
  } else if (!nextCard && deck.length === 0) {
    $("#result").text("¡Mazo agotado!");
  }
}

// ========================
// EVENTOS
// ========================
$(function () {
  $(".suit-btn").on("click", function (e) {
    e.preventDefault();
    if (roundActive) return;
    playerSuit = $(this).data("suit");
    $(".suit-btn").addClass('no-choosen');
    $(this).removeClass('choosen');
    $(this).addClass('choosen');
    /*
    $("#player-suit-label")
      .removeClass(SUITS.join(" "))
      .addClass(playerSuit)
      .text(SUIT_SYMBOL[playerSuit]);
    */
    $("#current-card, #next-card").empty();
    $("#result").text("");
    startRound();
  });

  $("#btn-change-suit").on("click", function (e) {
    e.preventDefault();
    if (roundActive) return;
    $(".suit-btn").removeClass('no-choosen');
    $('.suit-btn').removeClass('choosen');
    playerSuit = null;
    $("#player-suit-label").text("").removeClass(SUITS.join(" "));
    $("#current-card, #next-card").empty();
    $("#history").empty();
    historyIds = [];
    $("#result").text("");
    $("#score").text("0");
    $("#streak").text("0");
    $("#lives").text("3");
    $("#cards-left").text("");
    $("#remaining").empty();
  });

  $("#btn-new-round").on("click", function (e) {
    e.preventDefault();
    if (!playerSuit) return;
    $(".suit-btn").removeClass('no-choosen');
    $('.suit-btn').removeClass('choosen');
    $("#history").empty();
    historyIds = [];
    startRound();
  });

  $("#btn-higher").on("click", function (e) {
    e.preventDefault();
    if (!roundActive || lockGuess) return;
    revealNextThenScore(true);
  });
  $("#btn-lower").on("click", function (e) {
    e.preventDefault();
    if (!roundActive || lockGuess) return;
    revealNextThenScore(false);
  });

  $("button").on("click", function (e) {
    e.preventDefault();
  });
});
