export function createHospitalEffects(context) {

    const hospital = new Audio(
        new URL(
            '../../web/assets/audio/sfx/hospital-awakening.mp3',
            import.meta.url
        ).href
    );

    hospital.preload = 'auto';
    hospital.loop = false;
    hospital.volume = 1;

    return {
        async start(){
            hospital.currentTime = 0;
            await hospital.play();
            console.log('Hospital soundtrack playing');
        },
        stop(){
            hospital.pause();
        }
    };
}
