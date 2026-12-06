import{h as e,l as t,t as n}from"./jsx-runtime-Sh_GvvDL.js";import{t as r}from"./ScrollTrigger-CgaJaZYQ.js";import{t as i}from"./gsap-BvF2vzMh.js";var a=e(t(),1),o=n();i.registerPlugin(r);function s({services:e}){let t=(0,a.useRef)(null),n=(0,a.useRef)(null),r=(0,a.useRef)([]);return(0,a.useEffect)(()=>{let e=t.current,a=n.current,o=r.current;o.forEach((e,t)=>{i.set(e,{rotation:t%2==0?-8:8,transformOrigin:`bottom center`})});let s=()=>-(a.scrollWidth-e.getBoundingClientRect().width),c=i.timeline({scrollTrigger:{trigger:e,pin:!0,pinSpacing:!0,scrub:1,start:`top top`,anticipatePin:1,refreshPriority:-1,end:()=>`+=${Math.abs(s())}`,invalidateOnRefresh:!0}});return c.to(a,{x:s,ease:`none`,duration:10},0),o.forEach((e,t)=>{c.to(e,{rotation:0,ease:`power2.out`,duration:1.2},t*.6)}),()=>{c.scrollTrigger?.kill(),c.kill()}},[]),(0,o.jsxs)(o.Fragment,{children:[(0,o.jsx)(`style`,{children:`
        .services-section {
          width: 100%;
          height: 100vh;
          overflow: hidden;
          position: relative;
          background: transparent;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2rem;
        }

        .services-track-wrapper {
          width: 100%;
          overflow: hidden;
        }

        .services-track {
          display: flex;
          gap: 28px;
          padding: 20px 80px;
          align-items: center;
          will-change: transform;
          flex-shrink: 0;
        }

        .service-card {
          flex-shrink: 0;
          width: 320px;
          height: 440px;
          position: relative;
          border: 1px solid rgba(0, 0, 0, 0.1);
          background: #ffffff;
          box-shadow: 0 2px 16px rgba(0, 0, 0, 0.06);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 28px 24px;
          cursor: default;
          overflow: hidden;
          transition: border-color 0.4s ease, box-shadow 0.4s ease;
          will-change: transform;
        }

        @media (max-width: 768px) {
          .services-track {
            padding: 20px;
            gap: 16px;
          }

          .service-card {
            width: 280px;
            height: 400px;
          }
        }
      `}),(0,o.jsxs)(`section`,{ref:t,className:`services-section`,children:[(0,o.jsxs)(`p`,{className:`text-3xl lg:text-5xl text-center`,children:[`Our Core `,(0,o.jsx)(`br`,{}),` Services`]}),(0,o.jsx)(`div`,{className:`section-gradient-line`}),(0,o.jsx)(`div`,{className:`services-track-wrapper`,children:(0,o.jsx)(`div`,{ref:n,className:`services-track`,children:e.map((e,t)=>(0,o.jsx)(`div`,{className:`service-card rounded-xl`,style:{backgroundColor:e.accent,color:e.textcolor},ref:e=>r.current[t]=e,children:(0,o.jsxs)(`div`,{className:`flex flex-col justify-between h-full`,children:[(0,o.jsx)(`h3`,{className:`text-3xl`,children:e.title}),(0,o.jsx)(`p`,{children:e.description})]})},e.id))})})]})]})}var c=({features:e,businessimage:t,maintext:n,subtext:r})=>{let s=(0,a.useRef)(null),c=(0,a.useRef)([]);return(0,a.useEffect)(()=>{let e=i.context(()=>{i.fromTo(`.business-image`,{scale:.95,opacity:0},{scale:1,opacity:1,duration:1,ease:`power3.out`,scrollTrigger:{trigger:s.current,start:`top 85%`,toggleActions:`play none none reset`,invalidateOnRefresh:!0}}),i.fromTo(c.current,{opacity:0,y:60},{opacity:1,y:0,duration:.8,stagger:.18,ease:`power3.out`,scrollTrigger:{trigger:s.current,start:`top 80%`,toggleActions:`play none none reset`,invalidateOnRefresh:!0}})},s);return()=>e.revert()},[]),(0,o.jsxs)(`div`,{ref:s,className:`rounded-3xl bg-[#4b4640] \r
      px-3 py-10 \r
      lg:px-12 lg:py-16 \r
      text-white`,children:[(0,o.jsxs)(`div`,{className:`\r
        flex flex-col gap-6\r
        lg:flex-row lg:justify-between lg:items-center\r
        mb-10 lg:mb-16\r
      `,children:[(0,o.jsx)(`p`,{className:`\r
          text-3xl sm:text-4xl lg:text-5xl\r
          font-medium\r
          lg:max-w-lg\r
          leading-tight\r
        `,children:n}),(0,o.jsx)(`p`,{className:`\r
          text-sm sm:text-base\r
          text-white/80\r
          lg:max-w-xl\r
          leading-relaxed\r
        `,children:r})]}),(0,o.jsxs)(`div`,{className:`\r
        bg-[#514c46]\r
        border border-white/20\r
        rounded-3xl\r
        overflow-hidden\r
\r
        flex flex-col\r
        lg:flex-row\r
      `,children:[(0,o.jsx)(`div`,{className:`lg:w-1/2`,children:(0,o.jsx)(`img`,{src:t,alt:`Business`,className:`\r
            business-image\r
            w-full\r
            h-[260px]\r
            sm:h-[320px]\r
            lg:h-full\r
            object-cover\r
            lg:rounded-l-3xl\r
          `})}),(0,o.jsx)(`div`,{className:`flex flex-col lg:w-1/2 lg:px-10`,children:e.map((t,n)=>(0,o.jsxs)(`div`,{ref:e=>c.current[n]=e,className:`
              flex gap-5
              py-6 sm:py-8
              items-start
              ${n===e.length-1?``:`border-b border-white/20`}
            `,children:[(0,o.jsx)(`div`,{className:`\r
                flex justify-center items-center\r
                bg-[#d9a689]\r
                p-2\r
                rounded-full\r
                shrink-0\r
              `,children:(0,o.jsx)(`svg`,{xmlns:`http://www.w3.org/2000/svg`,width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`currentColor`,children:(0,o.jsx)(`path`,{d:`M20.707 6.293a1 1 0 0 1 0 1.414l-10 10a1 1 0 0 1 -1.414 0l-5 -5a1 1 0 0 1 1.414 -1.414l4.293 4.293l9.293 -9.293a1 1 0 0 1 1.414 0`})})}),(0,o.jsxs)(`div`,{className:`flex flex-col gap-2`,children:[(0,o.jsx)(`p`,{className:`\r
                  text-lg sm:text-xl lg:text-2xl\r
                  font-medium\r
                `,children:t.title}),(0,o.jsx)(`p`,{className:`\r
                  text-sm sm:text-base\r
                  text-white/80\r
                  leading-relaxed\r
                `,children:t.description})]})]},n))})]})]})};export{s as n,c as t};