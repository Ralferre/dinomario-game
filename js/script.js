/* Game elements identification */
const background = document.querySelector (".background");
const floor = document.querySelector (".floor");
const pipe = document.querySelector (".pipe");
const mario = document.querySelector (".mario");
const restart = document.querySelector (".restart");

/* Jump condition */
const jump = () => {
    mario.classList.add("jump");
    mario.src= "assets/images/mario_jump.png"

 setTimeout(() => {
    mario.classList.remove("jump");
    mario.src= "assets/images/mario_running.gif"
 }, 500);
}

/* Gameplay conditions */
const loop = setInterval(() => {
    const pipePosition = pipe.offsetLeft;
    const marioPosition = +window.getComputedStyle(mario).bottom.replace("px", "")

    if (pipePosition <= 80 && pipePosition > 0 && marioPosition < 100) {
        background.style.animationPlayState = "paused";
        floor.style.animationPlayState = "paused";
        pipe.style.animationPlayState = "paused";
        mario.style.animationPlayState = "paused";
        mario.src= "assets/images/mario_tonto.gif";
 
        clearInterval (loop);
    }
}, 10);

/* Controls */
document.addEventListener ("keydown", jump);
document.addEventListener("touchstart", jump);