package com.smartdevlab.service;

import com.smartdevlab.domain.reservation.Reservation;

/**
 * Port to the laboratory's server orchestrator (Kubernetes, Docker Swarm, Slurm...).
 * MockOrchestratorClient is used until the real one exists: implement this interface and
 * remove @Component from the mock.
 */
public interface OrchestratorClient {

    /** Starts the container with the chosen image on the reserved node and returns secure access credentials. */
    AccessInfo deploy(Reservation reservation);

    /** Stops the container and frees the node. */
    void release(Reservation reservation);

    record AccessInfo(String host, String user, String secret) {}
}
