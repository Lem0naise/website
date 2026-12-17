---
layout: post
title: "How the French got away with the first cyber-attack"
date: 2026-10-20 09:00:00 +0100
author: Indigo Nolan
permalink: /blog/first-cyber-attack
image: https://parisianfields.com/wp-content/uploads/2017/10/scan_20171017.jpg
tags: computer-science
excerpt: "How the Blanc brothers used a backspace signal in Chappe's optical telegraph to front-run the Paris stock market, and got away with it."
---

![Chappe optical telegraph](https://parisianfields.com/wp-content/uploads/2017/10/scan_20171017.jpg)

>Visit [chappe.indigo.spot](https://chappe.indigo.spot) for the demo!

Claude Chappe first demonstrated his new invention, the 'optical telegraph', in 1791. He proposed towers with a large rotating 'regulator' bar with two smaller 'indicator' arms. Each of the 92 usable positions of these arms mapped to a page in a codebook, which had 92 symbols per page - allowing 8,464 possible words. 
By 1845, the telegraph network spanned over 5,000km with over 500 stations, allowing messages to travel over 500 km/h.

However, there was a vulnerability - Chappe created a control signal to cancel the last transmitted sign; essentially a backspace key. The telegraph operator relayed every signal they saw immediately, and corrections would be applied later using the backspace signal.

In come the Blanc brothers, Joseph and Francois, French stockbrockers who worked in the southern city of Bordeaux. They bribed a telegraph operator, instructing the operator to insert a fake signal symbolising the movement of the Paris stock market that day, followed immediately by the 'backspace' signal into official government messages. This signal would travel across the entire telegraph network down to the Blanc brothers, but because of the backspace, would not show in the eventual message, thus acting as a hidden signal. Front-running the stock market over two years netted the brothers aroundd 100,000 francs.

Despite evidence of over 121 instances of the signal being used, the brothers did not face prison time, as there was no law against abusing the telegraph system in that way! Immediately after the trial, the French government natoinalised all telegraph neteworks, and banned transmitting unauthorised signals, the first cyber-defence law.


sources:



sources from:

https://www.schneier.com/blog/archives/2018/05/1834_the_first_.html

tom standage the victorian internet

https://dnacyber.com.au/first-cybercrime-the-1834-telegraph-hack-before-the-internet/

https://archives.touraine.fr/ark:/37621/l2t97wbhr6q0/38505a49-e452-4c03-a4e2-bf0cfe47ce5c

https://archives.touraine.fr/ark:/37621/25wq30n9z1cm/7104ce41-bfb1-4ee6-9e4b-d3545e1aa793

https://archives.touraine.fr/page/le-piratage-des-lignes-du-telegraphe-entre-1834-et-1836

The records confirm the core facts of the case:

    The Scheme: Between August 1834 and August 1836, the Blanc brothers corrupted a telegraph official in Tours. A Paris correspondent sent parcels containing gloves or stockings; the colour indicated whether the 3% government bond had risen or fallen. The official then inserted a pre-arranged false signal into the telegraph line, which was read in Bordeaux and passed to the Blancs.

    The Volume: The prosecution established that the brothers received this fraudulent signal 121 times over the two-year period.

    The Outcome: The jury found that the official had indeed transmitted non-official signals and received payments, but it also found he had not done so "in the exercise of his official employment." This technicality meant the corruption charges could not stand. The Blanc brothers were absolved (not strictly acquitted) and ordered to pay the costs of the trial.
    https://archives.touraine.fr/page/le-proces-des-freres-blanc⏎                                                                                                                                                                                                                            





Francois Blanc didn't do too bad for himself in later life - he founded the famous Monte Carlo casino in Monaco. 

\begin{thebibliography}{9}
\setlength{\itemsep}{0pt}
\scriptsize
\bibitem{standage} Standage, T. (1998). \textit{The Victorian Internet: The Remarkable Story of the Telegraph and the Nineteenth Century's On-Line Pioneers}. Walker \& Company.

\bibitem{holzmann} Holzmann, G. J., \& Pehrson, B. (1994). \textit{The Early History of Data Networks}. IEEE Computer Society Press.

\bibitem{gachot} Gachot, H. (1967). \textit{Le Télégraphe Optique de Claude Chappe}. Imprimerie et Edition Savernoises.

\bibitem{chappe1824} Chappe, I. U. J. (1824). \textit{Histoire de la télégraphie}. Paris: L'auteur.

\bibitem{shaffner} Shaffner, T. P. (1859). \textit{The Telegraph Manual: A Complete History and Description of the Semaphoric, Electric and Magnetic Telegraphs of Europe, Asia, Africa, and America, Ancient and Modern}. Pudney \& Russell.

\bibitem{archives_touraine} Archives départementales d'Indre-et-Loire. (n.d.). \textit{Un des premiers cas de "hacking" jugé à Tours en 1837 : l'affaire du piratage des télégraphes}. Retrieved from https://archives.touraine.fr/page/un-des-premiers-cas-de-hacking-juge-a-tours-en-1837-l-affaire-du-piratage-des-telegraphes

\bibitem{archives_touraine_proces} Archives départementales d'Indre-et-Loire. (n.d.). \textit{Le procès des frères Blanc}. Retrieved from https://archives.touraine.fr/page/le-proces-des-freres-blanc

\bibitem{radiofrance} Radio France. (2026, July 1). \textit{La folle histoire des frères Blanc, les premiers hackers français du XIXe siècle}. Retrieved from https://www.radiofrance.fr/francebleu/podcasts/stephane-bern-voyage-dans-le-temps/la-folle-histoire-des-freres-blanc-les-premiers-hackers-francais-du-xixe-siecle-5188390

\bibitem{caminteresse} Ça m'intéresse. (2025, January 12). \textit{Piratage du télégraphe Chappe : le procès des premiers hackers a eu lieu au XIXe siècle !}. Retrieved from https://www.caminteresse.fr/histoire/piratage-du-telegraphe-chappe-le-proces-des-premiers-hackers-a-eu-lieu-au-xixe-siecle-11199070/

\bibitem{bnf} Bibliothèque nationale de France. (n.d.). \textit{Le télégraphe optique de Chappe}. BnF Essentiels. Retrieved from https://essentiels.bnf.fr/fr/image/4885eea8-0ed3-429e-aec1-7f798e01799b-telegraphe-optique-chappe

\bibitem{schneier} Schneier, B. (2018, May 31). \textit{1834: The First Cyberattack}. Schneier on Security. Retrieved from https://www.schneier.com/blog/archives/2018/05/1834\_the\_first.html

\bibitem{itu} International Telecommunication Union. (n.d.). \textit{L'exposé des motifs du projet de loi déposé par le Ministre de l'Intérieur de l'époque est significatif}. Retrieved from https://www.itu.int

\bibitem{wikipedia} Wikipédia. (n.d.). \textit{Piratage du télégraphe Chappe}.
 \end{thebibliography}

\end{document}



