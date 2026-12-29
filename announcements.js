
const MetroAnnouncements = (() => {

    let enabled = true;
    let language = 'en';
    let voices = [];

    function loadVoices() {
        if ('speechSynthesis' in window) {
            voices = window.speechSynthesis.getVoices();
        }
    }

    loadVoices();

    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    function speak(text, lang = language) {

        if (!enabled || !('speechSynthesis' in window)) {
            return;
        }

        window.speechSynthesis.cancel();

        const announcement = new SpeechSynthesisUtterance(text);

        announcement.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        announcement.rate = 0.88;
        announcement.pitch = 1;
        announcement.volume = 1;

        const preferredVoice = voices.find(voice =>
            voice.lang.toLowerCase().startsWith(
                lang === 'hi' ? 'hi' : 'en-in'
            )
        );

        if (preferredVoice) {
            announcement.voice = preferredVoice;
        }

        window.speechSynthesis.speak(announcement);
    }

    function nextStation(name) {

        if (language === 'hi') {
            speak('अगला स्टेशन है, ' + name, 'hi');
        } else {
            speak('The next station is, ' + name, 'en');
        }
    }

    function arrived(name) {

        if (language === 'hi') {
            speak(
                'यात्रीगण कृपया ध्यान दें। अगला स्टेशन ' +
                name + ' आ गया है। दरवाजे खुलने की दिशा प्लेटफॉर्म की ओर है।',
                'hi'
            );
        } else {
            speak(
                'May I have your attention please. ' +
                'We have arrived at ' + name +
                '. Please mind the gap while boarding and alighting.',
                'en'
            );
        }
    }

    function doorsClosing() {

        if (language === 'hi') {
            speak('दरवाजे बंद हो रहे हैं। कृपया दरवाजों से दूर रहें।', 'hi');
        } else {
            speak('Doors are closing. Please stand clear of the doors.', 'en');
        }
    }

    function journeyComplete() {

        if (language === 'hi') {
            speak('यह इस यात्रा का अंतिम स्टेशन है। यात्रा करने के लिए धन्यवाद।', 'hi');
        } else {
            speak('This is the terminal station. Thank you for travelling with us.', 'en');
        }
    }

    function toggleLanguage() {

        language = language === 'en' ? 'hi' : 'en';

        return language;
    }

    function toggleEnabled() {

        enabled = !enabled;

        if (!enabled && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }

        return enabled;
    }

    return {
        speak,
        nextStation,
        arrived,
        doorsClosing,
        journeyComplete,
        toggleLanguage,
        toggleEnabled
    };

})();

window.MetroAnnouncements = MetroAnnouncements;
