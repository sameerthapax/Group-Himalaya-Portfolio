// The only place GSAP plugins are registered. Import gsap, ScrollTrigger and
// useGSAP from here, never from 'gsap' directly.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, MorphSVGPlugin, useGSAP)

export { gsap, ScrollTrigger, useGSAP }
