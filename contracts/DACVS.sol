// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DACVS - Decentralized Academic Credential Verification System
 * @author Air University CS Department
 * @notice Blockchain-based academic certificate issuance and verification
 */
contract DACVS {

    // ─────────────────────────────────────────────
    //  STATE VARIABLES
    // ─────────────────────────────────────────────

    address public admin;
    uint256 private _certIdCounter;

    struct Certificate {
        uint256 id;
        string  studentName;
        string  degree;
        string  program;
        string  institution;
        string  ipfsHash;        // IPFS CID of the PDF
        address issuedBy;        // University wallet address
        address studentWallet;
        uint256 issuedAt;        // Unix timestamp
        uint256 graduationYear;
        bool    isRevoked;
    }

    struct University {
        string  name;
        string  acronym;
        bool    isActive;
        uint256 registeredAt;
        uint256 totalIssued;
    }

    // Mappings
    mapping(address => University)      public universities;
    mapping(uint256 => Certificate)     public certificates;
    mapping(address => uint256[])       private studentCerts;   // student → cert IDs
    mapping(address => uint256[])       private universityCerts; // uni → cert IDs
    mapping(bytes32 => uint256)         private hashToCertId;   // ipfs hash → cert ID

    address[] private universityList;
    uint256   private totalUniversities;

    // ─────────────────────────────────────────────
    //  EVENTS
    // ─────────────────────────────────────────────

    event UniversityRegistered(address indexed uniWallet, string name, uint256 timestamp);
    event UniversityRevoked(address indexed uniWallet, uint256 timestamp);
    event CertificateIssued(
        uint256 indexed certId,
        address indexed studentWallet,
        address indexed issuedBy,
        string ipfsHash,
        uint256 timestamp
    );
    event CertificateRevoked(uint256 indexed certId, address indexed revokedBy, uint256 timestamp);

    // ─────────────────────────────────────────────
    //  MODIFIERS
    // ─────────────────────────────────────────────

    modifier onlyAdmin() {
        require(msg.sender == admin, "DACVS: Caller is not admin");
        _;
    }

    modifier onlyUniversity() {
        require(universities[msg.sender].isActive, "DACVS: Caller is not an authorized university");
        _;
    }

    modifier certExists(uint256 certId) {
        require(certId > 0 && certId <= _certIdCounter, "DACVS: Certificate does not exist");
        _;
    }

    // ─────────────────────────────────────────────
    //  CONSTRUCTOR
    // ─────────────────────────────────────────────

    constructor() {
        admin = msg.sender;
    }

    // ─────────────────────────────────────────────
    //  ADMIN FUNCTIONS
    // ─────────────────────────────────────────────

    /**
     * @notice Register a university to issue certificates
     * @param uniWallet The Ethereum address of the university
     * @param name      Full name of the university
     * @param acronym   Short acronym (e.g., "AU", "NUST")
     */
    function registerUniversity(
        address uniWallet,
        string calldata name,
        string calldata acronym
    ) external onlyAdmin {
        require(uniWallet != address(0), "DACVS: Invalid address");
        require(bytes(name).length > 0, "DACVS: Name cannot be empty");
        require(!universities[uniWallet].isActive, "DACVS: University already registered");

        universities[uniWallet] = University({
            name:         name,
            acronym:      acronym,
            isActive:     true,
            registeredAt: block.timestamp,
            totalIssued:  0
        });

        universityList.push(uniWallet);
        totalUniversities++;

        emit UniversityRegistered(uniWallet, name, block.timestamp);
    }

    /**
     * @notice Revoke a university's ability to issue certificates
     */
    function revokeUniversity(address uniWallet) external onlyAdmin {
        require(universities[uniWallet].isActive, "DACVS: University not active");
        universities[uniWallet].isActive = false;
        totalUniversities--;
        emit UniversityRevoked(uniWallet, block.timestamp);
    }

    // ─────────────────────────────────────────────
    //  UNIVERSITY FUNCTIONS
    // ─────────────────────────────────────────────

    /**
     * @notice Issue a new academic certificate
     */
    function issueCertificate(
        address studentWallet,
        string calldata studentName,
        string calldata degree,
        string calldata program,
        string calldata ipfsHash,
        uint256 graduationYear
    ) external onlyUniversity returns (uint256) {
        require(studentWallet != address(0), "DACVS: Invalid student address");
        require(bytes(studentName).length > 0, "DACVS: Student name required");
        require(bytes(ipfsHash).length > 0, "DACVS: IPFS hash required");

        _certIdCounter++;
        uint256 newId = _certIdCounter;

        certificates[newId] = Certificate({
            id:             newId,
            studentName:    studentName,
            degree:         degree,
            program:        program,
            institution:    universities[msg.sender].name,
            ipfsHash:       ipfsHash,
            issuedBy:       msg.sender,
            studentWallet:  studentWallet,
            issuedAt:       block.timestamp,
            graduationYear: graduationYear,
            isRevoked:      false
        });

        studentCerts[studentWallet].push(newId);
        universityCerts[msg.sender].push(newId);
        universities[msg.sender].totalIssued++;

        bytes32 hashKey = keccak256(abi.encodePacked(ipfsHash));
        hashToCertId[hashKey] = newId;

        emit CertificateIssued(newId, studentWallet, msg.sender, ipfsHash, block.timestamp);
        return newId;
    }

    /**
     * @notice Revoke an issued certificate
     */
    function revokeCertificate(uint256 certId) external onlyUniversity certExists(certId) {
        Certificate storage cert = certificates[certId];
        require(cert.issuedBy == msg.sender, "DACVS: You did not issue this certificate");
        require(!cert.isRevoked, "DACVS: Certificate already revoked");

        cert.isRevoked = true;
        emit CertificateRevoked(certId, msg.sender, block.timestamp);
    }

    // ─────────────────────────────────────────────
    //  PUBLIC VIEW FUNCTIONS
    // ─────────────────────────────────────────────

    /**
     * @notice Verify a certificate by ID — returns full details
     */
    function verifyCertificate(uint256 certId)
        external view certExists(certId)
        returns (Certificate memory)
    {
        return certificates[certId];
    }

    /**
     * @notice Verify by IPFS hash
     */
    function verifyByHash(string calldata ipfsHash)
        external view
        returns (Certificate memory, bool found)
    {
        bytes32 hashKey = keccak256(abi.encodePacked(ipfsHash));
        uint256 certId = hashToCertId[hashKey];
        if (certId == 0) {
            Certificate memory empty;
            return (empty, false);
        }
        return (certificates[certId], true);
    }

    /**
     * @notice Get all certificate IDs for a student
     */
    function getStudentCertificates(address studentWallet)
        external view
        returns (uint256[] memory)
    {
        return studentCerts[studentWallet];
    }

    /**
     * @notice Get all certificate IDs issued by a university
     */
    function getUniversityCertificates(address uniWallet)
        external view
        returns (uint256[] memory)
    {
        return universityCerts[uniWallet];
    }

    /**
     * @notice Get all registered university addresses
     */
    function getAllUniversities()
        external view
        returns (address[] memory)
    {
        return universityList;
    }

    /**
     * @notice Get system statistics
     */
    function getStats()
        external view
        returns (
            uint256 totalCerts,
            uint256 activeUniversities,
            address adminAddress
        )
    {
        return (_certIdCounter, totalUniversities, admin);
    }

    /**
     * @notice Check if an address is a registered university
     */
    function isUniversity(address addr) external view returns (bool) {
        return universities[addr].isActive;
    }

    /**
     * @notice Check if caller is admin
     */
    function isAdmin(address addr) external view returns (bool) {
        return addr == admin;
    }
}
