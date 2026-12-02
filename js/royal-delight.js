/* Royal Arena Delight layer. Visual-only enhancement; gameplay logic remains untouched. */
(() => {
 if (window.__royalDelightLoaded) return;
 window.__royalDelightLoaded = true;
 const css = `
:root{--ra-pink:#ff6fae;--ra-cyan:#62e8df;--ra-gold:#ffe17b;--ra-purple:#9b83ff}
body{background:radial-gradient(ellipse at 8% 4%,#ff70ae30,transparent 34%),radial-gradient(ellipse at 92% 12%,#4cdce633,transparent 32%),linear-gradient(145deg,#182b54,#101a35 54%,#21153f)!important;color:#fff8ec}
.top,.panel{border:1px solid #ffe19a99!important;background:linear-gradient(135deg,#2a4170,#1b274d)!important;box-shadow:0 5px 0 #080e25,0 13px 28px #04081955,inset 0 1px #ffffff24!important}
.mark{background:linear-gradient(145deg,#fff7bd,#ffd45e 42%,#ff8a5b)!important;color:#55306b!important;border:2px solid #fff1b6;box-shadow:0 0 0 4px #ffb85b30,0 7px 18px #ff9d4b40}
.title{color:#fff4d0;text-shadow:0 2px 12px #ffcf6b50}.sub{color:#8ff4ee!important}
button,.intro-choice,.sh-btn,.rg-btn{transition:transform .16s ease,filter .16s ease,box-shadow .16s ease}
button:not(:disabled):hover,.intro-choice:hover,.sh-btn:not(:disabled):hover,.rg-btn:not(:disabled):hover{transform:translateY(-2px);filter:brightness(1.12) saturate(1.12);box-shadow:0 8px 18px #050b2455}
button.primary,.intro-primary,.sh-primary,.rg-btn.primary{background:linear-gradient(115deg,#fff6a9,#ffd35e 42%,#ff9a5b)!important;color:#34264c!important;border:2px solid #fff0ae!important;box-shadow:0 5px 0 #a94f39,0 10px 22px #ffad5540!important}
#introFlow{overflow:hidden;background:radial-gradient(circle at 14% 18%,#ff6fae2b 0 2px,transparent 3px),radial-gradient(circle at 84% 24%,#62e8e055 0 2px,transparent 3px),radial-gradient(ellipse at 50% 10%,#425e9c,#202e60 48%,#101832)!important}
#introFlow:before,#introFlow:after{content:"";position:fixed;pointer-events:none;z-index:0;border-radius:50%;width:42vmax;height:42vmax;opacity:.23;background:radial-gradient(circle,#ff77b5,transparent 68%);animation:raDrift 13s ease-in-out infinite alternate}
#introFlow:before{left:-24vmax;top:-17vmax}#introFlow:after{right:-25vmax;bottom:-25vmax;background:radial-gradient(circle,#5be5e3,transparent 68%);animation-delay:-6s}
.intro-panel:has(.lobby-shell){isolation:isolate;z-index:1;overflow:hidden;border:2px solid #ffe29b!important;border-radius:30px!important;background:linear-gradient(145deg,#2a3e75,#191f4b 58%,#39225b)!important;box-shadow:0 26px 90px #05091dcc,inset 0 1px #ffffff55,0 0 0 7px #ffca6430!important}
.intro-panel:has(.lobby-shell):before{height:6px!important;background:linear-gradient(90deg,#ff6fae,#ffd75e,#6ce9d4,#8c83ff,#ff6fae)!important;background-size:220% 100%;animation:raRainbow 7s linear infinite}
.lobby-top{border-bottom:1px solid #ffffff24!important}.lobby-top .intro-brand{background:linear-gradient(90deg,#fff7c8,#ffd56b 42%,#ff9bc5 76%,#9ff8ee);-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important}
.lobby-edition{color:#9ff3ed!important}.lobby-crown{color:#ffe28b!important;filter:drop-shadow(0 7px 12px #ffb64d66);animation:raCrown 3.8s ease-in-out infinite}
.lobby-eyebrow{color:#77f1e3!important}.lobby-welcome h1{color:#fff5d9!important;text-shadow:0 3px 18px #ffb5d455}.lobby-welcome p{color:#d5e2ff!important}
.lobby-profile{border:1px solid #ffdc8d!important;background:linear-gradient(100deg,#394d83,#29396d 55%,#543c83)!important;box-shadow:0 10px 26px #070d2a66,inset 0 1px #ffffff30!important}
.lobby-avatar{background:linear-gradient(145deg,#fff4a8,#ffb65c 58%,#ff75a8)!important;color:#422b65!important}
.lobby-player-copy b{color:#fff0b4!important}.lobby-player-copy span{color:#b9d7ef!important}
.lobby-profile-link{border-color:#7debe2!important;background:linear-gradient(145deg,#264e70,#20385d)!important;color:#d9fffa!important}
.lobby-section-heading span{color:#ffe28f!important}.lobby-section-heading i{color:#a8c7ed!important}
.intro-choice.lobby-feature,.intro-choice.lobby-card{border:1px solid #ffffff7a!important;border-radius:21px!important;color:#fff!important;box-shadow:0 9px 22px #080d2c66,inset 0 1px #ffffff48!important;overflow:hidden}
.intro-choice.lobby-feature{background:linear-gradient(115deg,#ff6f9e,#f05d89 35%,#a35ce5 72%,#5b73e9)!important;border:2px solid #ffd9e8!important;box-shadow:0 8px 0 #803d8c,0 15px 26px #d65eae33!important}
.intro-choice.lobby-leaderboard{background:linear-gradient(140deg,#1d9dba,#176c9e 52%,#244b8f)!important;border-color:#8cf4ef!important;box-shadow:0 7px 0 #124d79,0 14px 24px #20c6dc22!important}
.intro-choice.lobby-friends{background:linear-gradient(140deg,#24a878,#167b77 54%,#245a83)!important;border-color:#a8f4c8!important;box-shadow:0 7px 0 #14534f,0 14px 24px #2dd59d22!important}
.intro-choice.lobby-feature b,.intro-choice.lobby-card b{color:#fff!important;font-size:16px;letter-spacing:.5px}
.intro-choice.lobby-feature>span:not(.lobby-card-icon),.intro-choice.lobby-card>span:not(.lobby-card-icon){color:#f4f7ff!important;line-height:1.45}
.lobby-card-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(145deg,#ffffff55,#ffffff15);border:1px solid #ffffff75;box-shadow:inset 0 1px #ffffff88,0 5px 12px #07102b33;color:#fff;font-size:26px!important}
.lobby-card-arrow{color:#fff!important;font-size:25px!important}.lobby-admin{border:1px solid #ffe09b!important;background:linear-gradient(110deg,#a66b24,#7650a7 60%,#345b94)!important;color:#fff!important}
.lobby-admin b,.lobby-admin>span:not(.lobby-card-icon){color:#fff!important}.lobby-theme-toggle{border:1px solid #ffffff66!important;background:linear-gradient(145deg,#5b6fba,#37447f)!important;color:#fff!important}
.lobby-footer{color:#c2d6f5!important}.lobby-footer .intro-back{color:#b9e9f0!important}
#socialHub{background:radial-gradient(ellipse at 15% 0%,#3a5c9b,#1a2854 55%,#111832)!important}
.sh-head,.sh-card{border:1px solid #9beee6!important;border-radius:19px!important;background:linear-gradient(145deg,#2d477d,#202d5b 65%,#392e6d)!important;box-shadow:0 12px 30px #070d2c66,inset 0 1px #ffffff28!important}
.sh-title{color:#fff0b5;text-shadow:0 2px 12px #ffd36b55}.sh-card h2{color:#a6f4ed}.sh-muted,.sh-card p{color:#d0def6}
.sh-item,.sh-chat,.sh-code-panel{background:linear-gradient(135deg,#17284c,#23345f)!important;border-color:#607eb4!important;color:#fff!important}
.sh-row input,.sh-row select{background:#111e3c!important;color:#fff!important;border:1px solid #7898ca!important}
.sh-btn{border-color:#8bdedb!important;background:linear-gradient(145deg,#365b91,#253b70)!important;color:#fff!important}
.player{border:1px solid #8ce8df!important;border-radius:16px!important;background:linear-gradient(145deg,#263d70,#1c2c56)!important;box-shadow:0 5px 0 #0c1734,0 9px 18px #050a2055!important}
.player.active{border:2px solid #ffe17b!important;background:linear-gradient(145deg,#5b4c86,#263f78)!important;box-shadow:0 0 0 3px #ffd45c33,0 0 24px #ffd45c55!important}
.pname{color:#fff5d6!important}.pstat{color:#a9eee5!important}.piece-icon{text-shadow:0 3px 10px #000b,0 0 12px currentColor!important}
.scene-frame{border:7px solid #ffd16b!important;border-radius:25px!important;background:radial-gradient(ellipse at 50% 45%,#5bd5bb,#176b73 52%,#26396f)!important;box-shadow:0 8px 0 #92543b,0 20px 42px #05091a99,inset 0 0 0 3px #ffffff55,inset 0 2px 18px #ffffff44!important}
.scene-frame:before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;border-radius:16px;background:linear-gradient(135deg,#ffffff20,transparent 35%,transparent 70%,#ffffff12)}
.die-readout{border:1px solid #fff0b2!important;background:linear-gradient(145deg,#6a3c83ed,#27366fef)!important;color:#fff3c8!important;box-shadow:0 5px 18px #07102c77!important}
.die-readout b{color:#fff!important;text-shadow:0 0 14px #ffe27a}.scene-hint{background:#17264bdc!important;color:#c9fff4!important;border:1px solid #83e6df66}
.turn-title{color:#ffe79a!important}.turn-hint{color:#b5f0e7!important}
#powerBtn{border:1px solid #ffe38b!important;background:linear-gradient(135deg,#7a4bb2,#3b4e9b)!important;color:#fff!important;box-shadow:0 4px 0 #312c70!important}
.message{border-radius:14px!important;color:#fff!important}.rules{color:#a9d9ee!important}
.overlay{background:#080d24d9!important;backdrop-filter:blur(12px) saturate(1.2)!important}
.modal{border:2px solid #ffe09a!important;border-radius:25px!important;background:linear-gradient(145deg,#354b83,#202b5d 65%,#432e70)!important;box-shadow:0 25px 90px #03071acc,0 0 0 6px #ffca6430!important}
.modal h2{color:#fff0ad!important;text-shadow:0 3px 15px #ffd36b44}.modal p,.modal label{color:#d7e7ff!important}.modal select{background:#142347!important;color:#fff!important;border-color:#89dcd9!important}
.hero-orbit{background:radial-gradient(circle at 35% 25%,#fff8c5,#ffbd57 40%,#ff6d9f 73%,#6547a4)!important;border-color:#fff0a8!important;box-shadow:inset 0 0 0 5px #a74b76,0 0 0 7px #ffca67,0 0 35px #ff82ba66!important}
#royalGraphicsPanel{border-color:#8bece5!important;background:linear-gradient(135deg,#2d477d,#202d5b)!important;border-radius:16px!important}
#royalBoardGame{background:radial-gradient(ellipse at 12% 0%,#4b6bb1,#1d2b5b 54%,#111832)!important}
#royalBoardGame .rg-card{border:1px solid #8fe8e0!important;border-radius:19px!important;background:linear-gradient(145deg,#2c477d,#202e5e)!important;box-shadow:0 12px 28px #050b2866!important}
#royalBoardGame .rg-brand,#royalBoardGame .rg-heading{color:#fff0a9!important}#royalBoardGame .rg-sub,#royalBoardGame .rg-note{color:#c9dcf5!important}
#royalBoardGame .rg-btn{border-color:#8fe8e0!important;background:linear-gradient(145deg,#365b91,#253b70)!important;color:#fff!important}
#royalBoardGame .rg-btn.primary{background:linear-gradient(115deg,#fff6a9,#ffd35e 42%,#ff9a5b)!important;color:#34264c!important}
#royalBoardGame .rg-player{border-color:#6c91c4!important;background:linear-gradient(145deg,#273f75,#1c2d59)!important;color:#fff}
#royalBoardGame .rg-player.active{border-color:#ffe17b!important;box-shadow:0 0 0 2px #ffd45c44,0 0 18px #ffd45c33}
#royalBoardGame .rg-status{color:#a8f4e9!important}#royalBoardGame .rg-history{color:#d6e3f6!important}
#royalBoardGame .rg-board{border-color:#ffd36b!important;box-shadow:0 28px 26px #05091b,0 38px 0 -8px #9b633a,0 44px 0 -9px #151d3a,inset 0 0 0 5px #fff0a6!important}
#royalBoardGame .rg-square.light{background:#fff0d3!important}#royalBoardGame .rg-square.dark{background:#4f7ab0!important}
#royalBoardGame .rg-cardface.red{background:#ff536f!important}#royalBoardGame .rg-cardface.blue{background:#258bea!important}#royalBoardGame .rg-cardface.green{background:#16b981!important}#royalBoardGame .rg-cardface.yellow{background:#ffd43b!important;color:#30264b!important}
#royalBoardGame .rg-cardface.wild{background:conic-gradient(#ff536f 0 25%,#258bea 0 50%,#16b981 0 75%,#ffd43b 0)!important}
#royalBoardGame .rg-color.red{background:#ff536f!important}#royalBoardGame .rg-color.blue{background:#258bea!important}#royalBoardGame .rg-color.green{background:#16b981!important}#royalBoardGame .rg-color.yellow{background:#ffd43b!important}
@keyframes raDrift{to{transform:translate(9vw,7vh) scale(1.12)}}@keyframes raRainbow{to{background-position:220% 0}}
@keyframes raCrown{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-7px) rotate(4deg)}}
@keyframes raSpark{0%{opacity:0;transform:scale(.3) rotate(0)}35%{opacity:1}100%{opacity:0;transform:scale(1.2) rotate(100deg)}}
@keyframes raPop{0%{transform:scale(.94)}55%{transform:scale(1.045)}100%{transform:scale(1)}}
.ra-spark-burst{position:absolute;z-index:8;left:var(--x);top:var(--y);width:9px;height:9px;border-radius:3px;pointer-events:none;background:var(--c);box-shadow:0 0 12px var(--c);animation:raSpark .75s ease-out forwards}
.ra-die-pop{animation:raPop .38s cubic-bezier(.2,.9,.3,1.3)}

/* ROYAL ARENA: WHITE + SKY PREMIUM VISUAL SYSTEM */
:root{color-scheme:light;--ra-white:#fff;--ra-ice:#f5fbff;--ra-sky:#68c8ff;--ra-blue:#279be8;--ra-deep:#176bb2;--ra-ink:#24384d;--ra-muted:#6d8195;--ra-line:#dcecf7;--ra-pink:#ff79b5;--ra-violet:#a68bff;--ra-mint:#62dfc1;--ra-yellow:#ffd86b}
html,body{background:#f7fbff!important;color:var(--ra-ink)!important}
body{background:radial-gradient(ellipse at 8% 0%,#dff4ff 0,transparent 34%),radial-gradient(ellipse at 96% 8%,#ffe7f2 0,transparent 27%),radial-gradient(ellipse at 80% 95%,#e8e3ff 0,transparent 30%),linear-gradient(145deg,#fff 0%,#f5faff 54%,#edf7ff 100%)!important;color:var(--ra-ink)!important}
.top,.panel,.player{color:var(--ra-ink)!important;background:linear-gradient(145deg,#fff 0%,#f8fcff 72%,#eef8ff 100%)!important;border:1px solid #d8eaf7!important;border-radius:19px!important;box-shadow:0 5px 0 #d9eaf5,0 12px 28px #7da9c51c,inset 0 1px #fff!important}
.top{position:relative;overflow:hidden}.top:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 20%,#fff9 48%,transparent 70%);transform:translateX(-130%);animation:raSheen 8s ease-in-out infinite}
.mark{background:linear-gradient(145deg,#fff,#bce8ff 58%,#8ad2ff)!important;color:#1675b8!important;border:1px solid #c4eaff!important;box-shadow:0 5px 15px #69bfff35, inset 0 1px #fff!important}
.title,.turn-title,.pname{color:#203b55!important;text-shadow:none!important}.sub,.pstat,.turn-hint,.rules{color:#71899d!important}
button,.sh-btn,.rg-btn{color:#235273!important;border:1px solid #c7e6f8!important;background:linear-gradient(180deg,#fff,#eaf7ff)!important;box-shadow:0 4px 0 #d3e9f6,0 7px 15px #6da9d21c!important;border-radius:13px!important;transition:transform .18s ease,box-shadow .18s ease,filter .18s ease!important}
button:not(:disabled):hover,.intro-choice:hover,.sh-btn:not(:disabled):hover,.rg-btn:not(:disabled):hover{transform:translateY(-3px) scale(1.015)!important;filter:saturate(1.12)!important;box-shadow:0 7px 0 #c8e5f5,0 13px 22px #5aa9df30!important}
button:not(:disabled):active,.sh-btn:not(:disabled):active,.rg-btn:not(:disabled):active{transform:translateY(1px) scale(.985)!important}
button.primary,.intro-primary,.sh-primary,.rg-btn.primary{background:linear-gradient(115deg,#8cdbff,#4cb7f4 48%,#2799e8)!important;color:#fff!important;border:1px solid #8bd7ff!important;box-shadow:0 5px 0 #187bc1,0 10px 24px #45b7f44d!important;text-shadow:0 1px 2px #1269a955!important}
#introFlow{isolation:isolate;overflow:hidden;background:radial-gradient(circle at 12% 18%,#ff8cc733 0 3px,transparent 4px),radial-gradient(circle at 86% 22%,#65d9ff66 0 3px,transparent 4px),radial-gradient(ellipse at 50% 0%,#fff 0%,#eff9ff 50%,#e5f3ff 100%)!important;color:#24384d!important}
#introFlow:before,#introFlow:after{content:"";position:fixed;pointer-events:none;z-index:0;border-radius:50%;width:45vmax;height:45vmax;opacity:.35;filter:blur(8px);background:radial-gradient(circle,#a8e3ff,transparent 68%);animation:raDrift 15s ease-in-out infinite alternate}
#introFlow:before{left:-27vmax;top:-18vmax}#introFlow:after{right:-28vmax;bottom:-26vmax;background:radial-gradient(circle,#ffd7ea,transparent 68%);animation-delay:-7s}
.intro-panel:has(.lobby-shell){isolation:isolate;z-index:1;overflow:hidden;border:1px solid #d4eaf8!important;border-radius:30px!important;background:linear-gradient(145deg,#fff,#f4faff 70%,#edf7ff)!important;box-shadow:0 24px 75px #4c8db52b,inset 0 1px #fff,0 0 0 6px #fff9!important}
.intro-panel:has(.lobby-shell):before{height:5px!important;background:linear-gradient(90deg,#65caff,#9c91ff,#ff9cc9,#ffd86b,#65dfc4,#65caff)!important;background-size:240% 100%;animation:raRainbow 6s linear infinite}
.lobby-top{border-bottom:1px solid #e2eef6!important}.lobby-top .intro-brand{background:linear-gradient(90deg,#168ed8,#55b8ee 45%,#9a83eb 75%,#ed82b6);-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important}
.lobby-edition,.lobby-eyebrow{color:#319bd5!important}.lobby-crown{color:#f4b82d!important;filter:drop-shadow(0 6px 10px #ffc94d55);animation:raCrown 3.8s ease-in-out infinite}
.lobby-welcome h1{color:#203d58!important;text-shadow:none!important}.lobby-welcome p{color:#71879a!important}
.lobby-profile{border:1px solid #d4e9f7!important;background:linear-gradient(100deg,#fff,#edf8ff 70%,#f4efff)!important;box-shadow:0 9px 22px #508cb51c,inset 0 1px #fff!important}
.lobby-avatar{background:linear-gradient(145deg,#fff,#a9e2ff 58%,#b7a8ff)!important;color:#176eaa!important}
.lobby-player-copy b{color:#27445e!important}.lobby-player-copy span{color:#75899a!important}
.lobby-profile-link{border-color:#b8e3f8!important;background:linear-gradient(145deg,#fff,#e8f7ff)!important;color:#277fb5!important}
.lobby-section-heading span{color:#277fb5!important}.lobby-section-heading i{color:#9bb4c7!important}
.intro-choice.lobby-feature,.intro-choice.lobby-card{border:1px solid #d8e9f5!important;border-radius:21px!important;color:#24445e!important;box-shadow:0 8px 20px #477fa51a,inset 0 1px #fff!important;overflow:hidden}
.intro-choice.lobby-feature{background:linear-gradient(120deg,#eaf8ff,#d9efff 48%,#f3eaff)!important;border:1px solid #bfe4f8!important;box-shadow:0 5px 0 #c6e5f5,0 12px 24px #63b4e52b!important}
.intro-choice.lobby-leaderboard{background:linear-gradient(140deg,#e4f8ff,#cceeff 55%,#e7e6ff)!important;border-color:#b9e4f8!important;box-shadow:0 5px 0 #c5e4f2,0 12px 22px #49b9dc20!important}
.intro-choice.lobby-friends{background:linear-gradient(140deg,#e7fff6,#d2f8e9 54%,#e7f4ff)!important;border-color:#bcebd9!important;box-shadow:0 5px 0 #c4eade,0 12px 22px #42c99a1c!important}
.intro-choice.lobby-feature b,.intro-choice.lobby-card b{color:#234761!important;font-size:16px;letter-spacing:.2px}
.intro-choice.lobby-feature>span:not(.lobby-card-icon),.intro-choice.lobby-card>span:not(.lobby-card-icon){color:#668096!important;line-height:1.45}
.lobby-card-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(145deg,#fff,#e2f4ff);border:1px solid #d4eafa;box-shadow:inset 0 1px #fff,0 5px 12px #4788ad1b;color:#299bd9!important;font-size:26px!important}
.lobby-card-arrow{color:#58aede!important;font-size:25px!important}.lobby-admin{border:1px solid #f3dba4!important;background:linear-gradient(110deg,#fff8e5,#f2eaff 60%,#e5f5ff)!important;color:#35516a!important}
.lobby-admin b,.lobby-admin>span:not(.lobby-card-icon){color:#35516a!important}.lobby-theme-toggle{border:1px solid #cce6f5!important;background:linear-gradient(145deg,#fff,#eaf6ff)!important;color:#347eaa!important}
.lobby-footer{color:#7890a3!important}.lobby-footer .intro-back{color:#3e9acb!important}
#socialHub{background:radial-gradient(ellipse at 15% 0%,#fff,#edf8ff 60%,#f8f1ff)!important;color:#263f55!important}
.sh-head,.sh-card{border:1px solid #d6e9f5!important;border-radius:19px!important;background:linear-gradient(145deg,#fff,#f3faff 75%,#f4f0ff)!important;color:#29445c!important;box-shadow:0 10px 26px #538bb51c,inset 0 1px #fff!important}
.sh-title{color:#245f87!important;text-shadow:none}.sh-card h2{color:#328fc1!important}.sh-muted,.sh-card p{color:#71879a!important}
.sh-item,.sh-chat,.sh-code-panel{background:linear-gradient(135deg,#f5fbff,#eaf5fc)!important;border-color:#d6e9f5!important;color:#29445c!important}
.sh-row input,.sh-row select{background:#fff!important;color:#29445c!important;border:1px solid #cfe3f1!important}
.sh-btn{border-color:#c7e6f8!important;background:linear-gradient(145deg,#fff,#eaf7ff)!important;color:#2778a9!important}
.sh-msg{background:#e2f3ff!important;color:#29445c!important}
.player.active{border:2px solid #66c5f5!important;background:linear-gradient(145deg,#fff,#e3f5ff)!important;box-shadow:0 0 0 3px #70caff33,0 0 22px #65c5f544!important}
.pname{color:#23445f!important}.pstat{color:#6e879a!important}.piece-icon{text-shadow:0 3px 8px #62839a44,0 0 9px currentColor!important}
.scene-frame{border:6px solid #fff!important;border-radius:25px!important;background:radial-gradient(ellipse at 50% 35%,#eaffff,#c8f0ff 48%,#e8e2ff 100%)!important;box-shadow:0 7px 0 #d2e8f5,0 18px 38px #4e8eb52b,inset 0 0 0 1px #bfe5f7,inset 0 2px 16px #fff!important}
.scene-frame:before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;border-radius:18px;background:linear-gradient(135deg,#ffffff8a,transparent 35%,transparent 70%,#ffffff55)}
.die-readout{border:1px solid #c9e7f7!important;background:linear-gradient(145deg,#fff,#e8f7ff)!important;color:#286487!important;box-shadow:0 5px 16px #4b9acb25!important}
.die-readout b{color:#178bd0!important;text-shadow:0 0 12px #8cdbff}.scene-hint{background:#ffffffdf!important;color:#427b9e!important;border:1px solid #c7e7f6!important;box-shadow:0 4px 12px #4e91b51a}
.turn-title{color:#245778!important}.turn-hint{color:#71899b!important}
#powerBtn{border:1px solid #c8dff4!important;background:linear-gradient(135deg,#f0eaff,#d9eaff)!important;color:#6553a5!important;box-shadow:0 4px 0 #d6d9f1!important}
.message{border-radius:14px!important;color:#46657d!important;background:linear-gradient(120deg,#fff,#eff8ff)!important;border:1px solid #dfedf6!important}
.overlay{background:#dcecf4b8!important;backdrop-filter:blur(14px) saturate(1.2)!important}
.modal{border:1px solid #cce7f7!important;border-radius:25px!important;background:linear-gradient(145deg,#fff,#f2f9ff 65%,#f5f0ff)!important;color:#29445c!important;box-shadow:0 25px 75px #397aa333,0 0 0 6px #ffffffb8!important}
.modal h2{color:#245c83!important;text-shadow:none!important}.modal p,.modal label{color:#6d8295!important}.modal select{background:#fff!important;color:#29445c!important;border-color:#c7e3f3!important}
.hero-orbit{background:radial-gradient(circle at 35% 25%,#fff,#b9e9ff 40%,#c6b4ff 73%,#ffc8df)!important;border-color:#fff!important;box-shadow:inset 0 0 0 5px #b8e6f9,0 0 0 7px #d4efff,0 0 32px #84ceff55!important}
#royalGraphicsPanel{border-color:#d1e8f5!important;background:linear-gradient(135deg,#fff,#edf8ff)!important;border-radius:16px!important;color:#29445c!important}
#royalBoardGame{background:radial-gradient(ellipse at 12% 0%,#fff,#edf8ff 58%,#f4efff)!important;color:#29445c!important}
#royalBoardGame .rg-card{border:1px solid #d3e8f5!important;border-radius:19px!important;background:linear-gradient(145deg,#fff,#f0f8ff)!important;box-shadow:0 10px 25px #518cb51c!important}
#royalBoardGame .rg-brand,#royalBoardGame .rg-heading{color:#245b80!important}#royalBoardGame .rg-sub,#royalBoardGame .rg-note{color:#71879a!important}
#royalBoardGame .rg-btn{border-color:#c7e6f8!important;background:linear-gradient(145deg,#fff,#eaf7ff)!important;color:#2778a9!important}
#royalBoardGame .rg-btn.primary{background:linear-gradient(115deg,#8cdbff,#4cb7f4 48%,#2799e8)!important;color:#fff!important}
#royalBoardGame .rg-player{border-color:#d2e7f3!important;background:linear-gradient(145deg,#fff,#eff8ff)!important;color:#29445c!important}
#royalBoardGame .rg-player.active{border-color:#72cafa!important;box-shadow:0 0 0 2px #83d2ff44,0 0 18px #75c9f633}
#royalBoardGame .rg-status{color:#279b8b!important}#royalBoardGame .rg-history{color:#6e8295!important}
#royalBoardGame .rg-board{border-color:#fff!important;box-shadow:0 20px 24px #467da52b,0 30px 0 -8px #c4ddeb,0 36px 0 -9px #eff7fc,inset 0 0 0 5px #fff!important}
#royalBoardGame .rg-square.light{background:#f7fcff!important}#royalBoardGame .rg-square.dark{background:#a9dafa!important}
#royalBoardGame .rg-cardface.red{background:#ff668b!important}#royalBoardGame .rg-cardface.blue{background:#48b7f2!important}#royalBoardGame .rg-cardface.green{background:#42c99c!important}#royalBoardGame .rg-cardface.yellow{background:#ffd65c!important;color:#4b5360!important}
#royalBoardGame .rg-cardface.wild{background:conic-gradient(#ff668b 0 25%,#48b7f2 0 50%,#42c99c 0 75%,#ffd65c 0)!important}
#royalBoardGame .rg-color.red{background:#ff668b!important}#royalBoardGame .rg-color.blue{background:#48b7f2!important}#royalBoardGame .rg-color.green{background:#42c99c!important}#royalBoardGame .rg-color.yellow{background:#ffd65c!important}
@keyframes raSheen{0%,65%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
@keyframes raFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.lobby-card-icon,.lobby-crown{animation:raFloat 4s ease-in-out infinite}
.ra-spark-burst{width:10px;height:10px;border-radius:50%;filter:saturate(1.25);box-shadow:0 0 15px var(--c),0 0 28px color-mix(in srgb,var(--c) 45%,transparent)}
#introFlow .lobby-shell{animation:raPop .65s cubic-bezier(.2,.8,.2,1) both}
@media(prefers-reduced-motion:reduce){.top:after,#introFlow:before,#introFlow:after{animation:none!important}}

@media(max-width:650px){.scene-frame{border-width:5px!important;border-radius:19px!important}.top{flex-wrap:wrap}.actions{flex-wrap:wrap;justify-content:flex-end}.intro-choice.lobby-feature,.intro-choice.lobby-card{min-height:118px!important}.lobby-profile{flex-wrap:wrap}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}
`;
 const style=document.createElement('style');style.id='royalDelightStyles';style.textContent=css;document.head.appendChild(style);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const colors=['#ff6fae','#ffd45e','#6ce9d4','#9b83ff','#a8f06a','#ffffff'];
 function burst(target,count){if(reduced||!target)return;const rect=target.getBoundingClientRect();if(!rect.width||!rect.height)return;
  for(let i=0;i<count;i++){const bit=document.createElement('i');bit.className='ra-spark-burst';
   bit.style.setProperty('--x',(Math.random()*Math.max(1,rect.width-12))+'px');
   bit.style.setProperty('--y',(Math.random()*Math.max(1,rect.height-12))+'px');
   bit.style.setProperty('--c',colors[i%colors.length]);target.appendChild(bit);
   bit.addEventListener('animationend',()=>bit.remove(),{once:true});
  }}
 const die=document.getElementById('dieValue');
 if(die){let previous=die.textContent;new MutationObserver(()=>{if(die.textContent!==previous){previous=die.textContent;die.classList.remove('ra-die-pop');void die.offsetWidth;die.classList.add('ra-die-pop');burst(document.querySelector('.scene-frame'),10)}}).observe(die,{childList:true,characterData:true,subtree:true})}
 const message=document.getElementById('message');
 if(message){let previous=message.textContent;new MutationObserver(()=>{const next=message.textContent||'';if(next!==previous){previous=next;if(/win|winner|victory|wins|champion|climb|power.?up|bonus/i.test(next)){message.classList.remove('ra-die-pop');void message.offsetWidth;message.classList.add('ra-die-pop');burst(document.querySelector('.scene-frame'),20)}}}).observe(message,{childList:true,characterData:true,subtree:true})}
 // Short, soft menu chimes complement the existing game soundtrack and dice effects.
 let menuAudio=null;
 function playMenuChime(){
  try{
   if(localStorage.getItem('royalSound')==='off')return;
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
   if(!menuAudio)menuAudio=new AC();
   if(menuAudio.state==='suspended')menuAudio.resume().catch(()=>{});
   const now=menuAudio.currentTime;
   [659.25,880].forEach((hz,i)=>{
    const osc=menuAudio.createOscillator(),gain=menuAudio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(hz,now+i*.045);
    gain.gain.setValueAtTime(.0001,now+i*.045);
    gain.gain.exponentialRampToValueAtTime(.035,now+i*.045+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+i*.045+.13);
    osc.connect(gain);gain.connect(menuAudio.destination);
    osc.start(now+i*.045);osc.stop(now+i*.045+.15);
   });
  }catch(error){/* Audio is optional; never block a game action. */}
 }
 document.addEventListener('click',event=>{
  const target=event.target.closest('#introFlow [data-home],#introFlow #lobbyMusicOpen,#introFlow #lobbyProfileOpen,#socialHub .sh-btn,#royalBoardGame .rg-btn,#settingsBtn,#rulesBtn,#graphicsSettingsBtn,#audioSettingsBtn,#pmOpen');
  if(target&&!target.disabled&&target.id!=='soundBtn')playMenuChime();
 },{passive:true});

})();
