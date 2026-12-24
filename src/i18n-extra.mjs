// Texts for news, search, player comparison, calendar and sharing.
export const EXTRA = {
  uk: {
    quick: 'Швидкі посилання',
    news: 'Новини', newsLead: 'Оголошення команди та результати останніх матчів. Результати додаються самі, коли їх публікує ліга.', allNews: 'Усі новини', teamPost: 'Команда', event: 'Подія', auto: 'Матч', noNews: 'Новин ще немає.',
    won: 'Перемога', lost: 'Поразка', recap: (o, s, w) => `${w ? 'Перемога' : 'Поразка'} ${s}: ${o}`, best: (p, n) => `Найрезультативніший: ${p}, ${n}.`,
    search: 'Пошук', searchHint: 'Гравець, суперник або сезон', nothing: 'Нічого не знайдено. Спробуйте прізвище або назву суперника.', kPlayer: 'гравець', kMatch: 'матч', kSeason: 'сезон', kPage: 'сторінка', kNews: 'новина',
    compare: 'Порівняння гравців', compareLead: 'Оберіть двох гравців і сезон. Показники в середньому за матч.', compareWith: 'Порівняти з іншим', p1: 'Перший гравець', p2: 'Другий гравець', noSeason: 'Хтось із них не грав у цьому сезоні. Оберіть інший.', games: 'Матчів', js: 'Для порівняння потрібен JavaScript.',
    calG: 'Додати в Google Календар', calI: 'Інший календар', calNote: 'Календар оновлюється сам, коли ліга публікує розклад.',
    share: 'Поділитися', copied: 'Посилання скопійовано', who: 'Чиї кидки', which: 'Сезон', all: 'Усі', opp: 'Суперник', oppHint: 'Почніть вводити назву',
    event2: 'Найближчі події', forTeam: 'Для команди: додати новину', installed: 'Немає зв’язку. Показано збережену версію.',
  },
  pl: {
    quick: 'Szybkie linki',
    news: 'Aktualności', newsLead: 'Ogłoszenia drużyny i wyniki ostatnich meczów. Wyniki dodają się same, gdy opublikuje je liga.', allNews: 'Wszystkie aktualności', teamPost: 'Drużyna', event: 'Wydarzenie', auto: 'Mecz', noNews: 'Nie ma jeszcze aktualności.',
    won: 'Zwycięstwo', lost: 'Porażka', recap: (o, s, w) => `${w ? 'Zwycięstwo' : 'Porażka'} ${s}: ${o}`, best: (p, n) => `Najwięcej punktów: ${p}, ${n}.`,
    search: 'Szukaj', searchHint: 'Zawodnik, rywal lub sezon', nothing: 'Brak wyników. Spróbuj nazwiska albo nazwy rywala.', kPlayer: 'zawodnik', kMatch: 'mecz', kSeason: 'sezon', kPage: 'strona', kNews: 'aktualność',
    compare: 'Porównanie zawodników', compareLead: 'Wybierz dwóch zawodników i sezon. Wartości to średnie na mecz.', compareWith: 'Porównaj z innym', p1: 'Pierwszy zawodnik', p2: 'Drugi zawodnik', noSeason: 'Ktoś z nich nie grał w tym sezonie. Wybierz inny.', games: 'Mecze', js: 'Porównanie wymaga JavaScriptu.',
    calG: 'Dodaj do Kalendarza Google', calI: 'Inny kalendarz', calNote: 'Kalendarz aktualizuje się sam, gdy liga opublikuje terminarz.',
    share: 'Udostępnij', copied: 'Link skopiowany', who: 'Czyje rzuty', which: 'Sezon', all: 'Wszystkie', opp: 'Rywal', oppHint: 'Zacznij wpisywać nazwę',
    event2: 'Najbliższe wydarzenia', forTeam: 'Dla drużyny: dodaj aktualność', installed: 'Brak połączenia. To zapisana wersja.',
  },
  en: {
    quick: 'Quick links',
    news: 'News', newsLead: 'Team announcements and recent results. Results appear on their own once the league publishes them.', allNews: 'All news', teamPost: 'Team', event: 'Event', auto: 'Game', noNews: 'No news yet.',
    won: 'Win', lost: 'Loss', recap: (o, s, w) => `${w ? 'Win' : 'Loss'} ${s}: ${o}`, best: (p, n) => `Top scorer: ${p}, ${n}.`,
    search: 'Search', searchHint: 'Player, opponent or season', nothing: 'Nothing found. Try a surname or an opponent’s name.', kPlayer: 'player', kMatch: 'game', kSeason: 'season', kPage: 'page', kNews: 'news',
    compare: 'Compare players', compareLead: 'Pick two players and a season. Figures are per game.', compareWith: 'Compare with another', p1: 'First player', p2: 'Second player', noSeason: 'One of them did not play that season. Pick another.', games: 'Games', js: 'Comparing players needs JavaScript.',
    calG: 'Add to Google Calendar', calI: 'Other calendar', calNote: 'The calendar updates itself when the league publishes a schedule.',
    share: 'Share', copied: 'Link copied', who: 'Whose shots', which: 'Season', all: 'All', opp: 'Opponent', oppHint: 'Start typing a name',
    event2: 'Coming up', forTeam: 'For the team: add news', installed: 'You are offline. This is a saved version.',
  },
};
