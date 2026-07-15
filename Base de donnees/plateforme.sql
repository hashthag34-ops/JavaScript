-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : mer. 27 août 2025 à 09:19
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `plateforme`
--

-- --------------------------------------------------------

--
-- Structure de la table `annonce`
--

CREATE TABLE `annonce` (
  `id_annonce` int(11) NOT NULL,
  `matricule` char(50) NOT NULL,
  `contenu_annonce` text DEFAULT NULL,
  `date_envoye` datetime DEFAULT current_timestamp(),
  `destinataire` varchar(30) NOT NULL,
  `file` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `annonce`
--

INSERT INTO `annonce` (`id_annonce`, `matricule`, `contenu_annonce`, `date_envoye`, `destinataire`, `file`) VALUES
(1, '0001-TD', 'annonce pour les etudiants', '2025-08-26 23:47:01', 'Etudiant', NULL),
(2, '0001-TD', 'deuxième annonce pour les étudiants ', '2025-08-26 23:50:36', 'Etudiant', NULL);

-- --------------------------------------------------------

--
-- Structure de la table `attentes`
--

CREATE TABLE `attentes` (
  `id_attente` int(11) NOT NULL,
  `matricule_attente` varchar(50) NOT NULL,
  `nom_attente` varchar(50) NOT NULL,
  `prenom_attente` varchar(50) DEFAULT NULL,
  `username_attente` varchar(50) NOT NULL,
  `mdp_attente` varchar(8) NOT NULL,
  `email_attente` varchar(100) NOT NULL,
  `sexe_attente` varchar(10) NOT NULL,
  `telephone_attente` varchar(10) NOT NULL,
  `status_attente` varchar(15) NOT NULL,
  `niveau_attente` int(10) DEFAULT NULL,
  `role_attente` varchar(10) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Structure de la table `cours`
--

CREATE TABLE `cours` (
  `id_cours` int(11) NOT NULL,
  `titre` varchar(255) DEFAULT NULL,
  `fichier` varchar(255) DEFAULT NULL,
  `id_matiere` int(11) NOT NULL,
  `date_upload` datetime DEFAULT current_timestamp(),
  `matricule` varchar(50) NOT NULL,
  `annee_scolaire` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `cours`
--

INSERT INTO `cours` (`id_cours`, `titre`, `fichier`, `id_matiere`, `date_upload`, `matricule`, `annee_scolaire`) VALUES
(1, 'muahahaha', 'psy_2024-2025.accdb', 1, '2025-08-27 00:25:15', '0001-TD', '2024-2025'),
(2, 'expression', 'expression_2024-2025.pdf', 3, '2025-08-27 07:19:59', '0006-TD', '2024-2025');

-- --------------------------------------------------------

--
-- Structure de la table `matiere`
--

CREATE TABLE `matiere` (
  `id_matiere` int(11) NOT NULL,
  `nom_matiere` varchar(100) NOT NULL,
  `id_niveau` int(11) NOT NULL,
  `matricule` char(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `matiere`
--

INSERT INTO `matiere` (`id_matiere`, `nom_matiere`, `id_niveau`, `matricule`) VALUES
(1, 'Biologie ', 2, '0006-TD'),
(3, 'Français', 2, '0006-TD');

-- --------------------------------------------------------

--
-- Structure de la table `message`
--

CREATE TABLE `message` (
  `id_mess` int(11) NOT NULL,
  `matricule` char(50) NOT NULL,
  `contenu_mess` text DEFAULT NULL,
  `date_envoye` datetime DEFAULT current_timestamp(),
  `groupe` varchar(30) NOT NULL,
  `file` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `message`
--

INSERT INTO `message` (`id_mess`, `matricule`, `contenu_mess`, `date_envoye`, `groupe`, `file`) VALUES
(1, '0001-TD', 'premier modification ', '2025-08-26 22:46:17', 'Admin', NULL),
(3, '0006-TD', 'Premier message enseignants', '2025-08-27 07:12:39', 'Prof', NULL),
(4, '0006-TD', 'deuxieme mesage pour les enseignants avec image', '2025-08-27 07:14:10', 'Prof', 'j7wvqpyzxecdvoqzof9aelr3t.jpg'),
(5, '0006-TD', 'Premier message pour les L2', '2025-08-27 07:32:53', 'L2', NULL),
(6, '0006-TD', '', '2025-08-27 07:33:16', 'L2', 'u7ijqxlgjq80d20lju6qxt9gp.jpg'),
(7, '0003-td', 'sary', '2025-08-27 07:41:09', 'L2', NULL),
(8, '0003-td', '', '2025-08-27 07:41:41', 'L2', 'jew44wr1atw607mf8rojg13yb.jpg');

-- --------------------------------------------------------

--
-- Structure de la table `niveau`
--

CREATE TABLE `niveau` (
  `id_niveau` int(11) NOT NULL,
  `nom_niveau` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `niveau`
--

INSERT INTO `niveau` (`id_niveau`, `nom_niveau`) VALUES
(1, 'L1'),
(2, 'L2'),
(3, 'L3'),
(4, 'M1'),
(5, 'M2');

-- --------------------------------------------------------

--
-- Structure de la table `utilisateur`
--

CREATE TABLE `utilisateur` (
  `matricule` varchar(50) NOT NULL,
  `nom` varchar(50) NOT NULL,
  `prenom` varchar(50) DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `mdp` varchar(20) NOT NULL,
  `email` varchar(100) NOT NULL,
  `sexe` varchar(10) NOT NULL,
  `telephone` varchar(10) NOT NULL,
  `status` varchar(15) NOT NULL,
  `id_niveau` int(11) DEFAULT NULL,
  `role` varchar(10) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `utilisateur`
--

INSERT INTO `utilisateur` (`matricule`, `nom`, `prenom`, `username`, `mdp`, `email`, `sexe`, `telephone`, `status`, `id_niveau`, `role`) VALUES
('0001-TD', 'ANDRIATSARANIARIVO', 'Joseph Aimé', 'Hash Thag', 'humhum', 'hashthag34@gmail.com', 'M', '0345274836', 'Active', NULL, 'Admin'),
('0002-td', 'Frieren', 'Narovana', 'Frieren', '', 'frieren@gmail.com', 'F', '0326478395', 'Active', NULL, 'Admin'),
('0003-td', 'Ny Andry', 'Nirina', 'Ny Andry (L2)', '1234567', 'andriniainafinoana@gmail.com', 'M', '0324567857', 'Active', 2, 'Etudiant'),
('0006-TD', 'RAKOTO', 'Henry', 'Mr RAKOTO', 'miaou', 'rakoto@gmail.com', 'M', '0324567857', 'Active', NULL, 'Prof');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `annonce`
--
ALTER TABLE `annonce`
  ADD PRIMARY KEY (`id_annonce`),
  ADD KEY `matricule` (`matricule`);

--
-- Index pour la table `attentes`
--
ALTER TABLE `attentes`
  ADD PRIMARY KEY (`id_attente`),
  ADD KEY `fk_attentes_niveaux` (`niveau_attente`);

--
-- Index pour la table `cours`
--
ALTER TABLE `cours`
  ADD PRIMARY KEY (`id_cours`),
  ADD KEY `matiere_id` (`id_matiere`),
  ADD KEY `matricule` (`matricule`);

--
-- Index pour la table `matiere`
--
ALTER TABLE `matiere`
  ADD PRIMARY KEY (`id_matiere`),
  ADD KEY `matricule_prof` (`matricule`),
  ADD KEY `id_niveau` (`id_niveau`);

--
-- Index pour la table `message`
--
ALTER TABLE `message`
  ADD PRIMARY KEY (`id_mess`),
  ADD KEY `matricule` (`matricule`);

--
-- Index pour la table `niveau`
--
ALTER TABLE `niveau`
  ADD PRIMARY KEY (`id_niveau`);

--
-- Index pour la table `utilisateur`
--
ALTER TABLE `utilisateur`
  ADD PRIMARY KEY (`matricule`),
  ADD KEY `fk_utilisateur_niveau` (`id_niveau`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `annonce`
--
ALTER TABLE `annonce`
  MODIFY `id_annonce` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `attentes`
--
ALTER TABLE `attentes`
  MODIFY `id_attente` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pour la table `cours`
--
ALTER TABLE `cours`
  MODIFY `id_cours` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `matiere`
--
ALTER TABLE `matiere`
  MODIFY `id_matiere` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pour la table `message`
--
ALTER TABLE `message`
  MODIFY `id_mess` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT pour la table `niveau`
--
ALTER TABLE `niveau`
  MODIFY `id_niveau` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `annonce`
--
ALTER TABLE `annonce`
  ADD CONSTRAINT `annonce_ibfk_1` FOREIGN KEY (`matricule`) REFERENCES `utilisateur` (`matricule`) ON DELETE CASCADE;

--
-- Contraintes pour la table `attentes`
--
ALTER TABLE `attentes`
  ADD CONSTRAINT `fk_attentes_niveaux` FOREIGN KEY (`niveau_attente`) REFERENCES `niveau` (`id_niveau`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Contraintes pour la table `cours`
--
ALTER TABLE `cours`
  ADD CONSTRAINT `cours_ibfk_1` FOREIGN KEY (`matricule`) REFERENCES `utilisateur` (`matricule`) ON DELETE CASCADE,
  ADD CONSTRAINT `cours_ibfk_2` FOREIGN KEY (`id_matiere`) REFERENCES `matiere` (`id_matiere`) ON DELETE CASCADE;

--
-- Contraintes pour la table `matiere`
--
ALTER TABLE `matiere`
  ADD CONSTRAINT `matiere_ibfk_1` FOREIGN KEY (`id_niveau`) REFERENCES `niveau` (`id_niveau`),
  ADD CONSTRAINT `matiere_ibfk_2` FOREIGN KEY (`matricule`) REFERENCES `utilisateur` (`matricule`) ON DELETE CASCADE;

--
-- Contraintes pour la table `message`
--
ALTER TABLE `message`
  ADD CONSTRAINT `message_ibfk_1` FOREIGN KEY (`matricule`) REFERENCES `utilisateur` (`matricule`) ON DELETE CASCADE;

--
-- Contraintes pour la table `utilisateur`
--
ALTER TABLE `utilisateur`
  ADD CONSTRAINT `fk_utilisateur_niveau` FOREIGN KEY (`id_niveau`) REFERENCES `niveau` (`id_niveau`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
